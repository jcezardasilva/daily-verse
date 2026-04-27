FROM node:18

WORKDIR /home/app

COPY . .

RUN npm ci --omit=dev

EXPOSE 8080

CMD [ "node", "main.js" ]