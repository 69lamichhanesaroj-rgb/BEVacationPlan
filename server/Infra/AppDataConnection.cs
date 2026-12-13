namespace Infra;

using LinqToDB;
using LinqToDB.Data;
using Infra.Entities;

public class AppDataConnection(DataOptions options) : DataConnection(options)
{
    public ITable<Role> Roles => this.GetTable<Role>();
    public ITable<User> Users => this.GetTable<User>();
    
    public ITable<WorkScheduleDay> WorkScheduleDays => this.GetTable<WorkScheduleDay>();
    
    public ITable<Employee> Employees => this.GetTable<Employee>();
    
    public ITable<HolidayRule> HolidayRules => this.GetTable<HolidayRule>();
    
    public ITable<NonWorkingDay> NonWorkingDays => this.GetTable<NonWorkingDay>();
    
    public ITable<LedgerEntry> LedgerEntries => this.GetTable<LedgerEntry>();
    
    public ITable<HolidayRequest> HolidayRequests => this.GetTable<HolidayRequest>();
    
    public ITable<HolidayRequestEvent> HolidayRequestEvents => this.GetTable<HolidayRequestEvent>();
    
    public ITable<TransferRequest> TransferRequests => this.GetTable<TransferRequest>();
    
    public ITable<Obstacle> Obstacles => this.GetTable<Obstacle>();
    
    public ITable<ChangeLogEntry> ChangeLog => this.GetTable<ChangeLogEntry>();
    
}