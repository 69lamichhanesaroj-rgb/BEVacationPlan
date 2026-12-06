namespace Service;

// bundle of values(preset)

public static class HolidayRulePresets
{
    // our HolidayRulePresets are stored in String format, because the values are stored in the database as strings. The values are converted to decimal or boolean when they are used.
    public const string FerielovenMinimum = "Ferieloven (Minimum)";
    public const string FerielovenPlusWeek6 = "Ferieloven + 6. ferieuge";

    public static readonly Dictionary<string, Dictionary<string, string>> All = new() // It is a lookup table. give it a text (the key), get back a text (the value). Here the key is a rule name and the value is the rule’s value.
        // The outer dictionary is the preset name, the inner dictionary is the rule key/value pairs.
        // All means "all presets", not "all rules". Each preset has a subset of all rules.
    {
        [FerielovenMinimum] = new()
        {
            [HolidayRuleKeys.Week15DaysPerMonth] = "2.08", // key = rule name, value = rule value.
            [HolidayRuleKeys.Week6Enabled] = "false",
            [HolidayRuleKeys.Week6HoursPerMonth] = "3.083",
            [HolidayRuleKeys.FullTimeWeeklyHours] = "37",
            [HolidayRuleKeys.DebtMaxWeeks] = "1",
            [HolidayRuleKeys.TransferEnabled] = "false",
            [HolidayRuleKeys.TransferMaxDays] = "5",
            [HolidayRuleKeys.Week15DaysPerCalendarDay] = "0.07",
            [HolidayRuleKeys.Week6HoursPerCalendarDay] = "0.103"  // 2.08 / 30 = 0.07, 3.083 / 30 = 0.103
        },
        [FerielovenPlusWeek6] = new() // This is the default preset, used when seeding the database
        {
            [HolidayRuleKeys.Week15DaysPerMonth] = "2.08",
            [HolidayRuleKeys.Week6Enabled] = "true",
            [HolidayRuleKeys.Week6HoursPerMonth] = "3.08",
            [HolidayRuleKeys.FullTimeWeeklyHours] = "37",
            [HolidayRuleKeys.DebtMaxWeeks] = "1",
            [HolidayRuleKeys.TransferEnabled] = "false",
            [HolidayRuleKeys.TransferMaxDays] = "5",
            [HolidayRuleKeys.Week15DaysPerCalendarDay] = "0.07",
            [HolidayRuleKeys.Week6HoursPerCalendarDay] = "0.103",
        }
    };
}