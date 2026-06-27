import express, { Request, Response, NextFunction } from "express";
import dotenv from "dotenv";

dotenv.config();

const app = express();

app.get('/proxy/phone-stream', (req: Request, res: Response) => {
  const phoneUrl = 'http://192.168.31.111:4747/video';
  
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET');
  res.header('Content-Type', 'multipart/x-mixed-replace; boundary=frame');
  
  const http = require('http');
  const url = require('url');
  
  const options = url.parse(phoneUrl);
  
  const proxyRequest = http.request(options, (proxyResponse: any) => {
    Object.keys(proxyResponse.headers).forEach(key => {
      res.setHeader(key, proxyResponse.headers[key]);
    });
    
    proxyResponse.pipe(res);
  });
  
  proxyRequest.on('error', (err: any) => {
    console.error('Proxy error:', err);
    res.status(500).send('Stream error');
  });
  
  proxyRequest.end();
});
