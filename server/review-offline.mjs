import net from "node:net";
const connect=net.Socket.prototype.connect;
net.Socket.prototype.connect=function(...args){
 const a=Array.isArray(args[0])?args[0][0]:args[0],port=Number(a?.port??a),host=a?.host??"localhost";
 if(!["localhost","127.0.0.1","::1"].includes(host)||!(port>0&&port<65536)||!process.getActiveResourcesInfo||!process._getActiveHandles().some(h=>h instanceof net.Server&&h.address()?.port===port))throw Error("offline: only test listeners");
 return connect.apply(this,args)
};
