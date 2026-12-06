using System.Net.Http.Json;

namespace Service;

// The shape of one item in the API's answer. Property names match the JSON (case does not matter).
public record NagerHoliday(DateOnly Date, string LocalName, string Name, bool Global, string[]? Types);


// This class is responsible for calling the Nager.Date API to get public holidays for a given year.
public class PublicHolidayClient(HttpClient http)
{
    // async and await : a web calls take time, so await  waits for the response 
    public async Task<List<NagerHoliday>> GetPublicHolidaysAsync(int year)
    {
        //GetFromJsonAsync<List<NagerHoliday>> calls the URL and turns the JSON answer straight into our record
        var result = await http.GetFromJsonAsync<List<NagerHoliday>>($"api/v3/PublicHolidays/{year}/DK");
        return result ?? [];
        
    }
    
}