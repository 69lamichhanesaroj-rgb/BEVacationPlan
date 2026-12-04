using Infra;
using Infra.Entities;
using LinqToDB;

namespace Service.DemoData;

public class SeedHolidayRule(AppDataConnection db)
{
    public void Seed()
    {
        // 1 September 2020 = the day the new Holiday Act took effect
        var effectiveFrom = new DateOnly(2020, 9, 1);

        
        foreach (var (key, value) in HolidayRulePresets.All[HolidayRulePresets.FerielovenPlusWeek6])
        {
            if (db.HolidayRules.Any(r => r.RuleKey == key))
                continue;  // this rule already has history: never touch it

            db.Insert(new HolidayRule
            {
                RuleKey = key,
                RuleValue = value,
                EffectiveFrom = effectiveFrom,
                CreatedByUserId = null,
                CreatedAtUtc = DateTime.UtcNow
            });
        }
      
    }
}