namespace Service;

// All rule names in ONE place, like RoleNames. Only these keys are allowed.
public static class HolidayRuleKeys
{
    public const string Week15DaysPerMonth = "Week15.DaysPerMonth";   // days earned per month, weeks 1-5
    public const string Week6Enabled = "Week6.Enabled";               // does this company have the 6th week?
    public const string Week6HoursPerMonth = "Week6.HoursPerMonth";   // full-time hours earned per month, week 6
    public const string FullTimeWeeklyHours = "FullTimeWeeklyHours";  // 37
    public const string DebtMaxWeeks = "Debt.MaxWeeks";               // holiday debt allowed (in weeks)
    public const string TransferEnabled = "Transfer.Enabled";         // may holiday be transferred to the next year?
    public const string TransferMaxDays = "Transfer.MaxDays";         // how many days may be transferred

    // Which keys are true/false and which are numbers. Used to validate what the owner types.
    public static readonly string[] BoolKeys = [Week6Enabled, TransferEnabled];
    public static readonly string[] DecimalKeys =
        [Week15DaysPerMonth, Week6HoursPerMonth, FullTimeWeeklyHours, DebtMaxWeeks, TransferMaxDays,
         Week15DaysPerCalendarDay, Week6HoursPerCalendarDay];
    
    public const string Week15DaysPerCalendarDay = "Week15.DaysPerCalendarDay";   // partial months, weeks 1-5
    public const string Week6HoursPerCalendarDay = "Week6.HoursPerCalendarDay";   // partial months, week 6
    
}