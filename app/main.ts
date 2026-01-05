import * as net from "net";
import * as fs from "fs/promises";
import { parseRequest, type HttpRequest } from "./http_request";
import { buildHttpResponse, formatResponse, type HttpResponse } from "./http_response";
import path from "path";

// You can use print statements as follows for debugging, they'll be visible when running tests.
console.log("Logs from your program will appear here!");
const args = parseArgs(process.argv);
console.log(args);

const server = net.createServer((socket) => {
  socket.setEncoding("utf-8");
  socket.on("close", () => {
    socket.end();
  });
  socket.on("data", async (data) => {
    console.log(data.toString());
    const request = parseRequest(data.toString());
    console.log(request);
    const shouldClose = request.headers["Connection"] === "close";

    const response = request.method === "GET" ? await handleGetRequest(request, args.directory) : await handlePostRequest(request, args.directory);
    if (shouldClose) {
        response.headers["Connection"] = "close";
    }
    const requestEncodings = request.headers["Accept-Encoding"]?.split(",").map((e) => e.trim()) ?? [];
    if (requestEncodings.includes("gzip")) {
        response.headers["Content-Encoding"] = "gzip";
    }
    socket.write(formatResponse(response));
    if (shouldClose) {
        socket.end();
    }
  });
});

server.listen(4221, "localhost");

async function handleGetRequest(request: HttpRequest, directory: string | null): Promise<HttpResponse> {
    if (request.path === "/") {
        return buildHttpResponse(200, "OK").build();
    } else if (request.path.startsWith("/echo/")) {
        const value = request.path.slice("/echo/".length);
        return buildHttpResponse(200, "OK").setBody(value, "text/plain").build();
    } else if (request.path.startsWith("/user-agent")) {
        const userAgent = request.headers["User-Agent"];
        return buildHttpResponse(200, "OK").setBody(userAgent, "text/plain").build();
    } else if (request.path.startsWith("/files/")) {
        const filePath = request.path.slice("/files/".length);
        if (!directory) {
            return buildHttpResponse(404, "Not Found").build();
        }

        const fullPath = path.join(directory, filePath);
        if (!await fs.exists(fullPath)) {
            return buildHttpResponse(404, "Not Found").build();
        }
        const fileContent = await fs.readFile(fullPath, "utf8");
        return buildHttpResponse(200, "OK").setBody(fileContent, "application/octet-stream").build();
    }  else {
        return buildHttpResponse(404, "Not Found").build();
    }
}

async function handlePostRequest(request: HttpRequest, directory: string | null): Promise<HttpResponse> {
    if (request.path.startsWith("/files/")) {
        const filePath = request.path.slice("/files/".length);
        if (!directory) {
            return buildHttpResponse(404, "Not Found").build();
        }

        const fullPath = path.join(directory, filePath);
        await fs.writeFile(fullPath, request.body);
        return buildHttpResponse(201, "Created").build();
    }  else {
        return buildHttpResponse(404, "Not Found").build();
    }
}


type Args = {
    directory: string | null;
}

type ArgState = "init" | "directory";
function parseArgs(args: string[]) {
    let parsedArgs: Args = {
        directory: null,
    };

    let state: ArgState = "init";
    // skip bun and script name.
    args.slice(2).forEach((arg) => {
        switch (state) {
            case "init":
                if (arg === "--directory") {
                    state = "directory";
                }
                break;

            case "directory":
                parsedArgs.directory = arg;
                state = "init";
                break;
        }
    })

    return parsedArgs;
}
