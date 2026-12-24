package com.kamalkavin96.backend.huggingface.s3;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.HexFormat;
import java.util.Map;
import java.util.TreeMap;

/** AWS SigV4 for the HF S3 gateway. No SDK or Python runtime is required. */
final class HuggingFaceS3Signer {
    private static final DateTimeFormatter TIME=DateTimeFormatter.ofPattern("yyyyMMdd'T'HHmmss'Z'").withZone(ZoneOffset.UTC);
    private static final String REGION="us-east-1";
    private static final HexFormat HEX=HexFormat.of();
    private HuggingFaceS3Signer(){}
    static String sha256(byte[] value){
        try{return HEX.formatHex(MessageDigest.getInstance("SHA-256").digest(value));}
        catch(java.security.GeneralSecurityException ex){throw new IllegalStateException("SHA-256 unavailable");}
    }
    static String encode(String value,boolean keepSlash){
        StringBuilder out=new StringBuilder();
        for(byte b:value.getBytes(StandardCharsets.UTF_8)){
            int c=b&255;
            if(c>='A'&&c<='Z'||c>='a'&&c<='z'||c>='0'&&c<='9'||c=='-'||c=='_'||c=='.'||c=='~'||keepSlash&&c=='/')
                out.append((char)c);
            else out.append('%').append("0123456789ABCDEF".charAt(c>>>4)).append("0123456789ABCDEF".charAt(c&15));
        }
        return out.toString();
    }
    static Map<String,String> sign(String method,URI uri,String payloadHash,Map<String,String> supplied,
                                  String accessKey,String secret,Instant now){
        var headers=new TreeMap<String,String>();
        supplied.forEach((k,v)->headers.put(k.toLowerCase(java.util.Locale.ROOT),v.strip().replaceAll("[ \\t]+"," ")));
        headers.put("host",uri.getHost());
        headers.put("x-amz-date",TIME.format(now));
        headers.put("x-amz-content-sha256",payloadHash);
        String signed=String.join(";",headers.keySet());
        StringBuilder canonicalHeaders=new StringBuilder();
        headers.forEach((k,v)->canonicalHeaders.append(k).append(':').append(v).append('\n'));
        String canonical=method+"\n"+uri.getRawPath()+"\n"+canonicalQuery(uri)+"\n"+canonicalHeaders+"\n"+signed+"\n"+payloadHash;
        String date=headers.get("x-amz-date").substring(0,8);
        String scope=date+"/"+REGION+"/s3/aws4_request";
        String toSign="AWS4-HMAC-SHA256\n"+headers.get("x-amz-date")+"\n"+scope+"\n"+sha256(canonical.getBytes(StandardCharsets.UTF_8));
        byte[] signing=hmac(hmac(hmac(hmac(("AWS4"+secret).getBytes(StandardCharsets.UTF_8),date),REGION),"s3"),"aws4_request");
        String signature=HEX.formatHex(hmac(signing,toSign));
        java.util.Arrays.fill(signing,(byte)0);
        headers.remove("host"); // Java HttpClient sets Host itself.
        headers.put("authorization","AWS4-HMAC-SHA256 Credential="+accessKey+"/"+scope+", SignedHeaders="+signed+", Signature="+signature);
        return headers;
    }
    private static String canonicalQuery(URI uri){
        // All callers provide already percent-encoded name/value pairs, with no duplicate keys.
        String query=uri.getRawQuery();
        if(query==null||query.isEmpty())return "";
        return java.util.Arrays.stream(query.split("&")).sorted().collect(java.util.stream.Collectors.joining("&"));
    }
    private static byte[] hmac(byte[] key,String data){
        try {
            Mac mac=Mac.getInstance("HmacSHA256");mac.init(new SecretKeySpec(key,"HmacSHA256"));
            return mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
        }catch(java.security.GeneralSecurityException ex){throw new IllegalStateException("S3 request signing unavailable");}
    }
}
