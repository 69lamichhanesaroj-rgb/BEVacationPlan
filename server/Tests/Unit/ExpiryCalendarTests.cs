using Service;

namespace Tests.Unit;

// The Holiday Act and the KL agreement decide when earned hours expire.
public class ExpiryCalendarTests
{
    [Theory]
    [InlineData("2025-09-01", "2026-12-31")] // first day of the holiday year
    [InlineData("2026-08-31", "2026-12-31")] // last day of the same holiday year
    [InlineData("2026-09-01", "2027-12-31")] // next holiday year
    public void Week15_hours_expire_on_31_December_after_the_holiday_year(string earned, string expected)
    {
        var expiry = ExpiryCalendar.Week15Expiry(DateOnly.Parse(earned));

        Assert.Equal(DateOnly.Parse(expected), expiry);
    }

    [Fact]
    public void Week6_hours_expire_on_30_April_two_years_later()
    {
        var expiry = ExpiryCalendar.Week6Expiry(new DateOnly(2026, 3, 1));

        Assert.Equal(new DateOnly(2028, 4, 30), expiry);
    }

    [Fact]
    public void Week6_hours_can_be_used_from_1_May_the_year_before_expiry()
    {
        var usable = ExpiryCalendar.UsableFrom(LedgerAccounts.Week6, new DateOnly(2028, 4, 30));

        Assert.Equal(new DateOnly(2027, 5, 1), usable);
    }

    [Fact]
    public void Week15_hours_can_be_used_right_away()
    {
        var usable = ExpiryCalendar.UsableFrom(LedgerAccounts.Week15, new DateOnly(2027, 12, 31));

        Assert.Equal(DateOnly.MinValue, usable);
    }

    [Fact]
    public void Transfer_deadline_for_week15_is_the_expiry_date()
    {
        var deadline = ExpiryCalendar.TransferDeadline(LedgerAccounts.Week15, new DateOnly(2026, 12, 31));

        Assert.Equal(new DateOnly(2026, 12, 31), deadline);
    }

    [Fact]
    public void Transfer_deadline_for_week6_is_30_September_the_year_before()
    {
        var deadline = ExpiryCalendar.TransferDeadline(LedgerAccounts.Week6, new DateOnly(2028, 4, 30));

        Assert.Equal(new DateOnly(2027, 9, 30), deadline);
    }
}
