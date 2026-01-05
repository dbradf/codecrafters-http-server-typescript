
export type HttpResponse = {
    statusCode: number;
    status: string;
    headers: Record<string, string>;
    body: string;
}


export function formatResponse(response: HttpResponse): string {
    return `HTTP/1.1 ${response.statusCode} ${response.status}\r\n${formatHeaders(response.headers)}\r\n${response.body}}`;
}

function formatHeaders(headers: Record<string, string>): string {
    return Object.entries(headers).map(([key, value]) => `${key}: ${value}\r\n`).join("");
}

export function buildHttpResponse(statusCode: number, status: string): HttpResponseBuilder {
    return new HttpResponseBuilder(statusCode, status);
}

class HttpResponseBuilder {
    private statusCode: number;
    private status: string;
    private headers: Record<string, string> = {};
    private body: string = "";

    constructor(statusCode: number, status: string) {
        this.statusCode = statusCode;
        this.status = status;
    }
    
    addHeader(key: string, value: string): HttpResponseBuilder {
        this.headers[key] = value;
        return this;
    }

    setBody(body: string, contentType: string): HttpResponseBuilder {
        this.addHeader("Content-Length", body.length.toString());
        this.addHeader("Content-Type", contentType);
        this.body = body;
        return this;
    }

    build(): HttpResponse {
        return {
            statusCode: this.statusCode,
            status: this.status,
            headers: this.headers,
            body: this.body,
        };
    }
}
