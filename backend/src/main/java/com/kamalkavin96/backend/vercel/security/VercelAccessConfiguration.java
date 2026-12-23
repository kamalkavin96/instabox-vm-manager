package com.kamalkavin96.backend.vercel.security;

import com.kamalkavin96.backend.vercel.config.VercelSettings;
import jakarta.servlet.http.*;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.method.HandlerMethod;
import org.springframework.web.servlet.HandlerInterceptor;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/** Guard the matched controller, not the raw URL, so encoded paths cannot bypass access checks. */
@Configuration
public class VercelAccessConfiguration implements WebMvcConfigurer {
    private final VercelSettings settings;
    public VercelAccessConfiguration(VercelSettings settings){this.settings=settings;}
    @Override public void addInterceptors(InterceptorRegistry registry){
        registry.addInterceptor(new HandlerInterceptor(){
            @Override public boolean preHandle(HttpServletRequest req,HttpServletResponse res,Object handler)throws Exception{
                if(!(handler instanceof HandlerMethod method)||!method.getBeanType().getPackageName().startsWith("com.kamalkavin96.backend.vercel."))return true;
                res.setHeader("Cache-Control","no-store");
                if(!settings.enabled){reject(res,503,"Vercel integration is disabled");return false;}
                return true;
            }
        });
    }
    private void reject(HttpServletResponse res,int status,String message)throws java.io.IOException{
        res.setStatus(status);res.setContentType("application/json");res.getWriter().write("{\"message\":\""+message+"\"}");
    }
}
