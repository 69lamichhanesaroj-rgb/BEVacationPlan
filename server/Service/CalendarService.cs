using Infra;
using Infra.Entities;
using LinqToDB;

namespace Service;

public class CalendarService(AppDataConnection db, NonWorkingDayService nonWorkingDays)
{
    public CalendarDto Get(DateOnly fromDate, DateOnly toDate)
    {
        if (toDate < fromDate)
            throw new ArgumentException("to cannot be before from");
        if (toDate.DayNumber - fromDate.DayNumber > 366)
            throw new ArgumentException("The range can be at most 366 days ");


        // Everyone who was employed at some point in the period
        var employees = db.Employees.ToList()
            .Where(e => e.HireDate <= toDate && (e.EndDate == null || e.EndDate >= fromDate))
            .OrderBy(e => e.FullName)
            .ToList();
        
        var ids = employees.Select(e => e.Id).ToHashSet();
        
        var scheduleOf = db.WorkScheduleDays.ToList()
            .Where(d => ids.Contains(d.EmployeeId))
            .GroupBy(d => d.EmployeeId)
            .ToDictionary(g => g.Key, g => g.ToList());
        
        // Holiday that is still planned (pending, approved, cancelled )
        var requests = db.HolidayRequests.ToList()
                           .Where(r => ids.Contains(r.EmployeeId) && r.EndDate >= fromDate && r.StartDate <= toDate
                       && HolidayRequestStatuses.BlocksDates(r.Status))
                           .ToList();
        
        // Only approved holiday makes someone absent
        bool IsApproved(HolidayRequest request) =>
            request.Status == HolidayRequestStatuses.Approved
            || request.Status == HolidayRequestStatuses.CancellationRequested;
        
        var approvedBy = requests.Where(IsApproved).ToLookup(r => r.EmployeeId);
        var nonWorking = nonWorkingDays.GetRange(fromDate, toDate).ToDictionary(d => d.Date, d => d.Name);
        
        
        // the rows of the chart, one per person
        var employeeDtos = employees
            .Select(emp => new CalendarEmployeeDto(emp.Id, emp.FullName,
                requests.Where(r => r.EmployeeId == emp.Id)
                    .OrderBy(r => r.StartDate)
                    .Select(r => new CalendarPeriodDto(r.StartDate, r.EndDate, IsApproved(r) ? "Approved" : "Pending"))
                    .ToList()))
            .ToList();

        var days = new List<CalendarDayDto>();
        for (var date = fromDate; date <= toDate; date = date.AddDays(1))
        {
            string? closedReason = null;
            if (date.DayOfWeek is DayOfWeek.Saturday or DayOfWeek.Sunday)
                closedReason = "Weekend";
            else if (nonWorking.TryGetValue(date, out var holidayName))
                closedReason = holidayName;
            
            if (closedReason is not null)
            {
                days.Add(new CalendarDayDto(date, closedReason, 0, 0, 0));
                continue;
            }

            var scheduled = 0;
            var absent = 0;
            
            foreach (var person in employees)
            {
                if (person.HireDate > date || (person.EndDate.HasValue && person.EndDate.Value < date))
                    continue;  // not employed that day

                var schedule = scheduleOf.GetValueOrDefault(person.Id, new List<WorkScheduleDay>());
                if (EmployeeService.WorkMinutesOn(schedule, date) == 0)
                    continue; // does not work that weekday

                scheduled++;
                if (approvedBy[person.Id].Any(r => r.StartDate <= date && r.EndDate >= date))
                    absent++;
            }

            days.Add(new CalendarDayDto(date, null, scheduled, absent, scheduled - absent));
        }

        return new CalendarDto(fromDate, toDate, employeeDtos, days);
            
        }
    }
    