using Infra;
using Infra.Entities;
using LinqToDB;
using LinqToDB.Data;
using LinqToDB.DataProvider.SQLite;
using Microsoft.AspNetCore.Diagnostics;
using Service;
using Service.DemoData;
using Service.Security;
using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;

//Creates web application builder and configures services and middleware for the application. 
var builder = WebApplication.CreateBuilder(args);

//Database connection
var connectionString = builder.Configuration.GetConnectionString("Default") ?? "Data Source=holiday.db";

//Create options object once and share it for the whole application lifetime. This is important for SQLite, as it will keep the connection open and allow multiple connections to the same database.
builder.Services.AddSingleton(new DataOptions().UseSQLite(connectionString, SQLiteProvider.Microsoft));  //new DataOptions() creates LinqToDB's configuration object

//Create anew connection for each HTTP request and dispose it when the request ends
builder.Services.AddScoped<AppDataConnection>(); //Scoped means one instance per http request

builder.Services.AddSingleton<HashingPassword>(); //singleton because it holds no data and no connection, so one shared copy is fine
builder.Services.AddScoped<SeedRole>();
builder.Services.AddScoped<SeedUser>();

// JWT configuration
var jwtOptions = builder.Configuration.GetSection("Jwt").Get<JwtOptions>() // reads the Jwt section from appsettings.json and fills in a JwtOptions object with the values. This is possible because the property names match the JSON section names.
                 ?? throw new InvalidOperationException("Missing 'Jwt' section in configuration.");

if (Encoding.UTF8.GetByteCount(jwtOptions.Key) < 32)
    throw new InvalidOperationException("Jwt:Key must be at least 32 characters.");
builder.Services.AddSingleton(jwtOptions);
builder.Services.AddSingleton<TokenGen>();

builder.Services.AddScoped<AuthService>();
builder.Services.AddScoped<UserService>();
builder.Services.AddScoped<RoleService>();
builder.Services.AddScoped<EmployeeService>();
builder.Services.AddScoped<HolidayRuleService>();
builder.Services.AddScoped<SeedHolidayRule>();
builder.Services.AddScoped<LedgerService>();
builder.Services.AddScoped<HolidayRequestService>();
builder.Services.AddScoped<NonWorkingDayService>();
builder.Services.AddScoped<TransferService>();
builder.Services.AddScoped<ObstacleService>();
builder.Services.AddScoped<ChangeLogService>();
builder.Services.AddScoped<CalendarService>();

builder.Services.AddHttpClient<PublicHolidayClient>(client =>
{
    client.BaseAddress = new Uri("https://date.nager.at/");  // Set the base address for the HTTP client to the public holiday API. This allows the client to make requests to this API without needing to specify the full URL each time.
    client.Timeout = TimeSpan.FromSeconds(10); // Set a timeout for the HTTP request to avoid hanging indefinitely if the external service is slow or unresponsive.
});

// CORS lets the React client (running on another port/domain) call this API from the browser
var clientOrigin = builder.Configuration["Cors:Origin"] ?? "http://localhost:3000";
builder.Services.AddCors(options =>
    options.AddDefaultPolicy(policy => policy.WithOrigins(clientOrigin).AllowAnyHeader().AllowAnyMethod()));


builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options => //This configures the JWT authentication middleware to validate tokens using the settings from JwtOptions
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = jwtOptions.Issuer,
            ValidateAudience = true,
            ValidAudience = jwtOptions.Audience,
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtOptions.Key)),
            ValidateLifetime = true,
            ClockSkew = TimeSpan.Zero
        };
    });




builder.Services.AddAuthorization();

builder.Services.AddControllers();
builder.Services.AddOpenApiDocument(settings =>
    settings.SchemaSettings.SchemaProcessors.Add(new API.RequiredPropertiesProcessor())); // see RequiredPropertiesProcessor.cs

var app = builder.Build(); // before this line we register the services and this line built the container and is locked, after this we request pipeline on app



// Create tables on startup
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDataConnection>();

    // WAL journal mode is stored in the database file, so it applies to every connection opened
    // later. It lets readers keep working while a writer commits: without it, the client dashboard's
    // parallel API calls collide with the first balance calculation's writes, and SQLite fails with
    // "database is locked".
    db.Execute("PRAGMA journal_mode=WAL;");

    db.CreateTable<Role>(statementHeader: "CREATE TABLE IF NOT EXISTS {0}");
    db.CreateTable<User>(statementHeader: "CREATE TABLE IF NOT EXISTS {0}");
    db.CreateTable<Employee>(statementHeader: "CREATE TABLE IF NOT EXISTS {0}");
    db.CreateTable<WorkScheduleDay>(statementHeader: "CREATE TABLE IF NOT EXISTS {0}");
    db.CreateTable<HolidayRule>(statementHeader: "CREATE TABLE IF NOT EXISTS {0}");
    db.CreateTable<NonWorkingDay>(statementHeader: "CREATE TABLE IF NOT EXISTS {0}");
    db.CreateTable<LedgerEntry>(statementHeader: "CREATE TABLE IF NOT EXISTS {0}");
    db.CreateTable<HolidayRequest>(statementHeader: "CREATE TABLE IF NOT EXISTS {0}");
    db.CreateTable<HolidayRequestEvent>(statementHeader: "CREATE TABLE IF NOT EXISTS {0}");
    db.CreateTable<TransferRequest>(statementHeader: "CREATE TABLE IF NOT EXISTS {0}");
    db.CreateTable<Obstacle>(statementHeader: "CREATE TABLE IF NOT EXISTS {0}");
    db.CreateTable<ChangeLogEntry>(statementHeader: "CREATE TABLE IF NOT EXISTS {0}");
    
    
    // Unique indexes: the database itself refuses duplicates, even if our code has a bug 
    db.Execute("CREATE UNIQUE INDEX IF NOT EXISTS IX_Users_Email ON Users (Email)");                                  // one login per email
    db.Execute("CREATE UNIQUE INDEX IF NOT EXISTS IX_Employee_UserId ON Employees (UserId)");                         // one employee profile per login
    db.Execute("CREATE UNIQUE INDEX IF NOT EXISTS IX_WorkScheduleDay_Version ON WorkScheduleDays (EmployeeId, ValidFrom, Weekday)");
    db.Execute("CREATE UNIQUE INDEX IF NOT EXISTS IX_HolidayRules_Key_Date ON HolidayRules (RuleKey, EffectiveFrom)");
    db.Execute("CREATE UNIQUE INDEX IF NOT EXISTS IX_NonWorkingDays_Date ON NonWorkingDays (Date)");                   // Ensure that the Date column in the NonWorkingDays table is unique, preventing duplicate entries for the same date.
    db.Execute("CREATE UNIQUE INDEX IF NOT EXISTS IX_LedgerEntries_Accrual ON LedgerEntries (EmployeeId, Account, EntryDate) WHERE EntryType = 'Accrual'");
    db.Execute("CREATE UNIQUE INDEX IF NOT EXISTS IX_LedgerEntries_RequestEntry ON LedgerEntries (RequestId, EntryType) WHERE RequestId IS NOT NULL");
    db.Execute("CREATE UNIQUE INDEX IF NOT EXISTS IX_LedgerEntries_Settlement ON LedgerEntries (EmployeeId, Account, ExpiresOn, EntryType) WHERE EntryType IN ('PaidOut','Forfeited')");
    
    
    // Seed data: roles first, because users refer to them
    scope.ServiceProvider.GetRequiredService<SeedRole>().SeedRoles();
    scope.ServiceProvider.GetRequiredService<SeedUser>().SeedUsers();
    scope.ServiceProvider.GetRequiredService<SeedHolidayRule>().Seed();
}


// Unhandled exceptions become a JSON { message } body, so the React client always gets something
// it can parse (the browser receives plain-text exception dumps otherwise). The exception itself
// is written to the console instead of being sent to the browser.
app.UseExceptionHandler(errorApp =>
{
    errorApp.Run(async context =>
    {
        var exception = context.Features.Get<IExceptionHandlerFeature>()?.Error;
        context.RequestServices
            .GetRequiredService<ILogger<Program>>()
            .LogError(exception, "Unhandled exception while processing {Path}", context.Request.Path);

        context.Response.StatusCode = StatusCodes.Status500InternalServerError;
        await context.Response.WriteAsJsonAsync(new { message = "Something went wrong, please try again." });
    });
});

// Middleware order matters, CORS - authentication (who are you?) - authorization (are you allowed?)
app.UseCors();
app.UseAuthentication();
app.UseAuthorization();

//maps controllers to handle HTTP requests.(Registers MVC controller support ,discovering classes that inherits ControllerBase
app.MapControllers();
app.UseOpenApi();
app.UseSwaggerUi();

app.Run();
