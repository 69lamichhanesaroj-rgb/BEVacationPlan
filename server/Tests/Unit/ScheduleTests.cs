using Infra.Entities;
using Service;

namespace Tests.Unit;

// How many hours an employee works on a day / in a week, from the versioned schedule.
public class ScheduleTests
{
    private static readonly DateOnly FirstVersion = new(2026, 1, 5);   // a Monday
    private static readonly DateOnly SecondVersion = new(2026, 6, 1);  // a Monday

    // Version 1: Mon-Fri 08:00-15:30 (7.5 h a day).
    // Version 2: only Mon-Thu 08:00-12:00 (4 h a day), Friday off.
    private static List<WorkScheduleDay> Rows()
    {
        var rows = new List<WorkScheduleDay>();
        for (var day = 1; day <= 5; day++)
            rows.Add(new WorkScheduleDay { ValidFrom = FirstVersion, Weekday = day, StartMinutes = 480, EndMinutes = 930 });
        for (var day = 1; day <= 4; day++)
            rows.Add(new WorkScheduleDay { ValidFrom = SecondVersion, Weekday = day, StartMinutes = 480, EndMinutes = 720 });
        return rows;
    }

    [Fact]
    public void Work_minutes_use_the_schedule_valid_on_that_day()
    {
        Assert.Equal(450, EmployeeService.WorkMinutesOn(Rows(), new DateOnly(2026, 3, 4))); // Wednesday, version 1
        Assert.Equal(240, EmployeeService.WorkMinutesOn(Rows(), new DateOnly(2026, 6, 3))); // Wednesday, version 2
    }

    [Fact]
    public void Day_off_and_weekend_have_no_work_minutes()
    {
        Assert.Equal(0, EmployeeService.WorkMinutesOn(Rows(), new DateOnly(2026, 6, 5))); // Friday off in version 2
        Assert.Equal(0, EmployeeService.WorkMinutesOn(Rows(), new DateOnly(2026, 3, 7))); // Saturday
    }

    [Fact]
    public void No_work_minutes_before_the_first_schedule()
    {
        Assert.Equal(0, EmployeeService.WorkMinutesOn(Rows(), new DateOnly(2025, 12, 31)));
    }

    [Fact]
    public void Weekly_hours_follow_the_schedule_version()
    {
        Assert.Equal(37.5m, EmployeeService.WeeklyHoursOn(Rows(), new DateOnly(2026, 3, 4)));
        Assert.Equal(16m, EmployeeService.WeeklyHoursOn(Rows(), new DateOnly(2026, 6, 3)));
    }

    [Fact]
    public void Weekly_hours_are_zero_without_a_schedule()
    {
        Assert.Equal(0m, EmployeeService.WeeklyHoursOn([], new DateOnly(2026, 3, 4)));
    }
}
