import * as net from "net";

// You can use print statements as follows for debugging, they'll be visible when running tests.
console.log("Logs from your program will appear here!");

const server = net.createServer((socket) => {
  socket.setEncoding("utf-8");
  socket.on("close", () => {
    socket.end();
  });
  socket.on("data", (data) => {
    console.log(data.toString());
    const request = parseRequest(data.toString());
    console.log(request);
    if (request.path === "/") {
        socket.write(`HTTP/1.1 200 OK\r\n\r\n`);
    } else if (request.path.startsWith("/echo/")) {
        const value = request.path.slice("/echo/".length);
        socket.write(`HTTP/1.1 200 OK\r\nContent-Type: text/plain\r\nContent-Length: ${value.length}\r\n\r\n${value}`);
    }  else {
        socket.write(`HTTP/1.1 404 Not Found\r\n\r\n`);
    }
    socket.end();
  });
});

server.listen(4221, "localhost");

type HttpRequest = {
    method: "GET";
    path: string;
    headers: Record<string, string>;
    body: string;
}

type HttpParserState = "request-line" | "headers" | "body";
    

function parseRequest(request: string): HttpRequest {
    let state: HttpParserState = "request-line";
    let method = "GET" as const;
    let path: string | null = null;
    let headers: Record<string, string> = {};
    let body = "";

    request.split("\r\n").forEach(line => {
        switch (state) {
            case "request-line":
                const [methodStr, pathStr, _] = line.split(" ");
                if (methodStr !== "GET") {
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
