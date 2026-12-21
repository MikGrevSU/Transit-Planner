using Microsoft.EntityFrameworkCore;

namespace TransitPlanner.API.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
}
