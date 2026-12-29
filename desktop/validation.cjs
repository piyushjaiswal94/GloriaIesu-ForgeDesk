"use strict";
const net = require("node:net");
function localEndpoint(input) {
  const url = new URL(input);
  const h = url.hostname;
  const parts = h.split(".").map(Number);
  const privateIp = net.isIP(h) === 4 && (parts[0] === 10 ||
    (parts[0] === 192 && parts[1] === 168) ||
    (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) || parts[0] === 127);
  if (!["http:","https:"].includes(url.protocol) || !(h === "localhost" || privateIp) ||
      url.username || url.password || !["","/"].includes(url.pathname) || url.search || url.hash)
    throw new Error("Use a localhost or private IP server URL without a path.");
  return url;
}
function webUrl(input) {
  const url = new URL(input);
  if (!["http:","https:"].includes(url.protocol) || url.username || url.password)
    throw new Error("Only HTTP and HTTPS URLs are supported.");
  return url.href;
}
module.exports = {localEndpoint, webUrl};
