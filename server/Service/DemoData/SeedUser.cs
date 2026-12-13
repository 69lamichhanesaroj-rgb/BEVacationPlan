using Infra;
using Infra.Entities;
using LinqToDB;
using Service.Security;

namespace Service.DemoData;

public class SeedUser(AppDataConnection db, HashingPassword hp)
{
    private void Create(string email, string roleName, string password)
    {
        if (db.Users.Any(u => u.Email == email))
        {
            return;
        }

        var role = db.Roles.SingleOrDefault(r => r.RoleName == roleName)
                   ?? throw new InvalidOperationException($"Role '{roleName}' must be seeded before users.");

        var hash = hp.HashAndSaltPassword(password);

        db.Insert(new User
        {
            Email = email,
            RoleId = role.Id,
            PasswordHash = hash.Hash,
            PasswordSalt = hash.Salt
        });
    }

    // An employee also needs a profile and a work schedule, not only a login
    private void CreateEmployeeProfile(string email, string fullName)
    {
        var user = db.Users.Single(u => u.Email == email);
        if (db.Employees.Any(e => e.UserId == user.Id))
        {
            return;
        }

        var hireDate = new DateOnly(2025, 1, 6); // a Monday, because a schedule must start on a Monday

        var employee = new Employee
        {
            UserId = user.Id,
            FullName = fullName,
            HireDate = hireDate
        };
        db.Insert(employee);
        var employeeId = employee.Id;

        // Mon-Thu 08:00-15:30 (7.5h), Fri 08:00-15:00 (7h), times in minutes
        for (var weekday = 1; weekday <= 5; weekday++)
        {
            db.Insert(new WorkScheduleDay
            {
                EmployeeId = employeeId,
                ValidFrom = hireDate,
                Weekday = weekday,
                StartMinutes = 480,
                EndMinutes = weekday == 5 ? 900 : 930
            });
        }
    }

    public void SeedUsers()
    {
        Create("owner@businessesbjerg.com", RoleNames.SystemOwner, "owner123");
        Create("accountant@businessesbjerg.com", RoleNames.Accountant, "accountant123");
        Create("employee@businessesbjerg.com", RoleNames.Employee, "employee123");
        CreateEmployeeProfile("employee@businessesbjerg.com", "Demo Employee");
    }
}