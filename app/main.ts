import * as net from "net";
import { parseRequest, type HttpRequest } from "./http_request";
import { buildHttpResponse, formatResponse, type HttpResponse } from "./http_response";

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

    const response = handleRequest(request);
    socket.write(formatResponse(response));

    socket.end();
  });
});

server.listen(4221, "localhost");

function handleRequest(request: HttpRequest): HttpResponse {
    if (request.path === "/") {
        return buildHttpResponse(200, "OK").build();
    } else if (request.path.startsWith("/echo/")) {
        const value = request.path.slice("/echo/".length);
        return buildHttpResponse(200, "OK").setBody(value, "text/plain").build();
    } else if (request.path.startsWith("/user-agent")) {
        const userAgent = request.headers["User-Agent"];
        return buildHttpResponse(200, "OK").setBody(userAgent, "text/plain").build();
    }  else {
        return buildHttpResponse(404, "Not Found").build();
    }
}
