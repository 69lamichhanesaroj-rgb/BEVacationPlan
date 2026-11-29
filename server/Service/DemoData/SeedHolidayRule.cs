using Infra;
using Infra.Entities;
using LinqToDB;

namespace Service.DemoData;

public class SeedHolidayRule(AppDataConnection db)
{
    public void Seed()
    {
        if (db.HolidayRules.Any())
            return;    

        // 1 September 2020 = the day the new Holiday Act took effect
        var effectiveFrom = new DateOnly(2020, 9, 1);

        foreach (var (key, value) in HolidayRulePresets.All[HolidayRulePresets.FerielovenPlusWeek6])
        {
            db.Insert(new HolidayRule
            {
                RuleKey = key,
                RuleValue = value,
                EffectiveFrom = effectiveFrom,
                CreatedByUserId = null,  // null = created by the system
                CreatedAtUtc = DateTime.UtcNow
            });
        }
    }
}