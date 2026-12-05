
using System.Text;
using BeActive247.API.Data;
using BeActive247.API.Hubs;
using BeActive247.API.Middleware;
using BeActive247.API.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;

var builder = WebApplication.CreateBuilder(args);

// Controllers
builder.Services.AddControllers()
    .AddJsonOptions(options =>
    {
        options.JsonSerializerOptions.ReferenceHandler =
            System.Text.Json.Serialization.ReferenceHandler.IgnoreCycles;

        options.JsonSerializerOptions.Converters.Add(
            new System.Text.Json.Serialization.JsonStringEnumConverter());
    });

builder.Services.AddEndpointsApiExplorer();

// Swagger with JWT Bearer Authentication
builder.Services.AddSwaggerGen(options =>
{
    options.CustomSchemaIds(type => type.FullName);

    options.SwaggerDoc("v1", new OpenApiInfo
    {
        Title = "BeActive 24/7 API",
        Version = "v1"
    });

    options.AddSecurityDefinition(
        JwtBearerDefaults.AuthenticationScheme,
        new OpenApiSecurityScheme
        {
            Name = "Authorization",
            Description = "Enter: Bearer {your JWT token}",
            In = ParameterLocation.Header,
            Type = SecuritySchemeType.Http,
            Scheme = "bearer",
            BearerFormat = "JWT"
        });

    options.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme
            {
                Reference = new OpenApiReference
                {
                    Type = ReferenceType.SecurityScheme,
                    Id = JwtBearerDefaults.AuthenticationScheme
                }
            },
            Array.Empty<string>()
        }
    });
});

// Database
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlServer(
        builder.Configuration.GetConnectionString("BeActive247")
    ));

// Separate database for login accounts
builder.Services.AddDbContext<AuthDbContext>(options =>
    options.UseSqlServer(
        builder.Configuration.GetConnectionString("AuthDb")
    ));

// JWT Authentication
var jwtKey = builder.Configuration["Jwt:Key"]
    ?? "DEV_ONLY_CHANGE_THIS_KEY_TO_AT_LEAST_32_CHARS";

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,

            ValidIssuer = builder.Configuration["Jwt:Issuer"] ?? "BeActive247",
            ValidAudience = builder.Configuration["Jwt:Audience"] ?? "BeActive247Clients",

            IssuerSigningKey = new SymmetricSecurityKey(
                Encoding.UTF8.GetBytes(jwtKey)
            )
        };

        options.Events = new JwtBearerEvents
        {
            OnMessageReceived = context =>
            {
                var token = context.Request.Query["access_token"];

                if (!string.IsNullOrEmpty(token) &&
                    context.HttpContext.Request.Path.StartsWithSegments("/hubs/ride"))
                {
                    context.Token = token;
                }

                return Task.CompletedTask;
            }
        };
    });

// Authorization
builder.Services.AddAuthorization(options =>
{
    options.AddPolicy("Customer", policy =>
        policy.RequireRole("Customer"));

    options.AddPolicy("Driver", policy =>
        policy.RequireRole("Driver"));

    options.AddPolicy("Admin", policy =>
        policy.RequireRole("Admin"));
});

// COMMON CORS CONFIGURATION
// Development: allow any localhost port for website and Flutter Web.
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowFrontend", policy =>
    {
        policy
            .SetIsOriginAllowed(origin =>
            {
                if (Uri.TryCreate(origin, UriKind.Absolute, out var uri))
                {
                    return uri.Scheme == Uri.UriSchemeHttp &&
                           (uri.Host == "localhost" ||
                            uri.Host == "127.0.0.1");
                }

                return false;
            })
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
});

// SignalR
builder.Services.AddSignalR();
builder.Services.AddMemoryCache();

// Application Services
builder.Services.AddHttpClient<IGeoService, NominatimGeoService>(client =>
{
    client.DefaultRequestHeaders.UserAgent.ParseAdd(
        "BeActive247/1.0 (contact: configure-in-appsettings)"
    );
});

builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<IFareService, FareService>();
builder.Services.AddScoped<IBookingService, BookingService>();
builder.Services.AddScoped<IPaymentService, CashPaymentService>();
builder.Services.AddScoped<IFileStorage, LocalFileStorage>();
builder.Services.AddScoped<ISmsService, ConsoleSmsService>();
builder.Services.AddScoped<INotificationService, LogNotificationService>();

// Background Service
builder.Services.AddHostedService<DispatchBackgroundService>();

var app = builder.Build();

// Create/migrate both databases and seed the single admin account
await DbInitializer.InitializeAsync(
    app.Services,
    app.Configuration,
    app.Logger
);

if (app.Environment.IsDevelopment())
{
    app.UseDeveloperExceptionPage();
}

// Swagger
app.UseSwagger();
app.UseSwaggerUI(c =>
    c.SwaggerEndpoint("/swagger/v1/swagger.json", "BeActive 24/7 API v1"));

// Middleware
app.UseMiddleware<ExceptionMiddleware>();

app.UseRouting();

app.UseCors("AllowFrontend");

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

// SignalR Hub
app.MapHub<RideHub>("/hubs/ride");

app.Run();
