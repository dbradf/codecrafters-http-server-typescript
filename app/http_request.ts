
export type HttpRequest = {
    method: "GET";
    path: string;
    headers: Record<string, string>;
    body: string;
}

type HttpParserState = "request-line" | "headers" | "body";
    

export function parseRequest(request: string): HttpRequest {
    let state: HttpParserState = "request-line";
    let method: "GET" | "POST" = "GET";
    let path: string | null = null;
    let headers: Record<string, string> = {};
    let body = "";

    request.split("\r\n").forEach(line => {
        switch (state) {
            case "request-line":
                const [methodStr, pathStr, _] = line.split(" ");
                if (methodStr === "POST") {
                    method = "POST" as const;
                } else if (methodStr !== "GET") {
                    throw new Error("Only GET requests are supported");
                }
                path = pathStr;
                state = "headers";
                break;

            case "headers":
                if (line.trim().length === 0) {
                    state = "body";
                    break;
                }
                const [key, value] = line.split(": ");
                headers[key] = value;
                break;

            case "body":
                body += line;
                break;
        }
    });

    if (!path) {
        throw new Error("Path is required");
    }

    return { method, path, headers, body };
}
