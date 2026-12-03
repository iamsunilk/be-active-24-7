using System.Net;
namespace BeActive247.API.Middleware;
public class ExceptionMiddleware(RequestDelegate next,ILogger<ExceptionMiddleware> log)
{
    public async Task InvokeAsync(HttpContext context)
    {
        try{await next(context);}
        catch(Exception ex)
        {
            log.LogError(ex,"Request failed");
            var status=ex switch{UnauthorizedAccessException=>HttpStatusCode.Forbidden,KeyNotFoundException=>HttpStatusCode.NotFound,InvalidOperationException=>HttpStatusCode.BadRequest,_=>HttpStatusCode.InternalServerError};
            context.Response.StatusCode=(int)status;context.Response.ContentType="application/json";
            await context.Response.WriteAsJsonAsync(new{message=ex.Message});
        }
    }
}
