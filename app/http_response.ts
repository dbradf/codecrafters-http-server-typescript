
export type HttpResponse = {
    statusCode: number;
    status: string;
    headers: Record<string, string>;
    body: string;
}


export function formatResponse(response: HttpResponse): Uint8Array {
    const body = formatBody(response);
    const headers = { ...response.headers };
    if (body.length > 0) {
        headers["Content-Length"] = body.length.toString();
    }
    const encoder = new TextEncoder();
    const prolog =  encoder.encode(`HTTP/1.1 ${response.statusCode} ${response.status}\r\n${formatHeaders(headers)}\r\n`);
    const message = new Uint8Array(prolog.length + body.length);
    message.set(prolog, 0);
    message.set(body, prolog.length);
    return message;
}

function formatBody(response: HttpResponse): Uint8Array {
    if (response.headers["Content-Encoding"] === "gzip") {
        const compressed = Bun.gzipSync(response.body);
        console.log(compressed);
        return compressed;
    }

    const encoder = new TextEncoder();
    return encoder.encode(response.body);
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

    private formatBody(body: string): string {
        if (this.headers["Content-Encoding"] === "gzip") {
            return Bun.gzipSync(body).toString();
        }
        return body;
    }

    build(): HttpResponse {
        const headers = { ...this.headers };
        const formattedBody = this.formatBody(this.body);
        if (formattedBody.length > 0) {
            headers["Content-Length"] = formattedBody.length.toString();
        }

        return {
            statusCode: this.statusCode,
            status: this.status,
            headers: this.headers,
            body: formattedBody,
        };
    }
}
