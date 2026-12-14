using System.Globalization;
using Infra;
using Infra.Entities;
using LinqToDB;

namespace Service;

public class HolidayRuleService(AppDataConnection db, ChangeLogService changeLog)
{
    public List<HolidayRuleDto> GetHistory() // reads all rule rows from the database into memory as a list
    {
        return db.HolidayRules.ToList()
            .OrderBy(r => r.RuleKey).ThenBy(r => r.EffectiveFrom)
            .Select(ToDto).ToList();
    }

    // One row per rule: the value that is IN FORCE on the given date.
    public List<HolidayRuleDto> GetInForce(DateOnly date)
    {
        return db.HolidayRules.ToList()
            .Where(r => r.EffectiveFrom <= date)      // only values that have started
            .GroupBy(r => r.RuleKey)                  // one group per rule
            .Select(g => g.OrderByDescending(r => r.EffectiveFrom).First())   // newest start date wins
            .OrderBy(r => r.RuleKey)
            .Select(ToDto).ToList();
    }

    // Used by the ledger and the request logic later: "what was this rule on that day?"
    public string GetValue(string key, DateOnly date)
    {
        var row = db.HolidayRules.Where(r => r.RuleKey == key).ToList()
            .Where(r => r.EffectiveFrom <= date)
            .OrderByDescending(r => r.EffectiveFrom)
            .FirstOrDefault();

        return row?.RuleValue
               ?? throw new InvalidOperationException($"Rule '{key}' has no value on {date:yyyy-MM-dd}.");
    }

    public decimal GetDecimal(string key, DateOnly date) =>
        decimal.Parse(GetValue(key, date), CultureInfo.InvariantCulture);

    public bool GetBool(string key, DateOnly date) => GetValue(key, date) == "true";


    public Guid AddRule(string key, string value, DateOnly effectiveFrom, Guid actorUserId)
    {
        var cleanValue = ValidateValue(key, value);
        ValidateStartDate(effectiveFrom);

        if (Exists(key, effectiveFrom))
            throw new InvalidOperationException($"'{key}' already has a value starting {effectiveFrom:yyyy-MM-dd}.");

        var id = Insert(key, cleanValue, effectiveFrom, actorUserId);
        changeLog.Add(actorUserId, $"Rule {key} set to {cleanValue} from {effectiveFrom:yyyy-MM-dd}");
        return id;
    }

    // Applies a whole preset from a date. Returns how many rules were added.
    public int ApplyPreset(string presetName, DateOnly effectiveFrom, Guid actorUserId)
    {
        if (!HolidayRulePresets.All.TryGetValue(presetName, out var values))
            throw new ArgumentException($"Unknown preset '{presetName}'.");

        ValidateStartDate(effectiveFrom);

        using var transaction = db.BeginTransaction();   // all rules of the preset or none

        foreach (var (key, value) in values)
        {
            if (Exists(key, effectiveFrom))
                throw new InvalidOperationException($"'{key}' already has a value starting {effectiveFrom:yyyy-MM-dd}.");

            Insert(key, ValidateValue(key, value), effectiveFrom, actorUserId);
        }

        changeLog.Add(actorUserId, $"Preset '{presetName}' applied from {effectiveFrom:yyyy-MM-dd}");
        transaction.Commit();
        return values.Count;
    }

    // helper methods

    private bool Exists(string key, DateOnly effectiveFrom) =>
        db.HolidayRules.Where(r => r.RuleKey == key).ToList().Any(r => r.EffectiveFrom == effectiveFrom);

    private Guid Insert(string key, string value, DateOnly effectiveFrom, Guid? actorUserId)
    {
        var row = new HolidayRule
        {
            RuleKey = key,
            RuleValue = value,
            EffectiveFrom = effectiveFrom,
            CreatedByUserId = actorUserId,
            CreatedAtUtc = DateTime.UtcNow
        };
        db.Insert(row);
        return row.Id;
    }

    private static string ValidateValue(string key, string value)
    {
        value = value.Trim();

        if (HolidayRuleKeys.BoolKeys.Contains(key))
        {
            value = value.ToLowerInvariant();
            if (value != "true" && value != "false")
                throw new ArgumentException($"'{key}' must be true or false.");
            return value;
        }

        if (HolidayRuleKeys.DecimalKeys.Contains(key))
        {
            // AllowDecimalPoint ONLY: "2,08" must be rejected. With other styles, C# would read "2,08" as 208!
            if (!decimal.TryParse(value, NumberStyles.AllowDecimalPoint, CultureInfo.InvariantCulture, out var number)) // InvariantCulture means “always read the dot as the decimal point”
                throw new ArgumentException($"'{key}' must be a positive number written with a dot, for example 2.08.");
            return number.ToString(CultureInfo.InvariantCulture);
        }

        throw new ArgumentException($"Unknown rule '{key}'.");
    }

    private static void ValidateStartDate(DateOnly effectiveFrom)
    {
        if (effectiveFrom.Day != 1)
            throw new ArgumentException("A rule must start on the 1st of a month, because holiday is earned per month.");

        if (effectiveFrom < DateOnly.FromDateTime(DateTime.Today))
            throw new ArgumentException("A rule cannot start in the past: that would rewrite history.");
    }

    private static HolidayRuleDto ToDto(HolidayRule r) =>
        new(r.Id, r.RuleKey, r.RuleValue, r.EffectiveFrom, r.CreatedByUserId, r.CreatedAtUtc);
}