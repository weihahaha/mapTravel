import express from 'express';
import { createServer as createViteServer } from 'vite';
import axios from 'axios';
import cors from 'cors';
import path from 'path';

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

// Load station names
let stationNameToCode: Record<string, string> = {};

async function initStationNames() {
  try {
    const res = await axios.get('https://kyfw.12306.cn/otn/resources/js/framework/station_name.js', {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      }
    });
    const dataStr = res.data;
    // format: var station_names ='@bjb|北京北|VAP|beijingbei|bjb|0@bjd|北京东|BOP|
    const match = dataStr.match(/var station_names \='(.*?)';/);
    if (match && match[1]) {
      const stations = match[1].split('@').filter(Boolean);
      stations.forEach((s: string) => {
        const parts = s.split('|');
        if (parts.length >= 3) {
          const name = parts[1];
          const code = parts[2];
          stationNameToCode[name] = code;
        }
      });
      console.log(`Loaded ${Object.keys(stationNameToCode).length} station names.`);
    }
  } catch (err) {
    console.error('Failed to load station names from 12306', err);
  }
}
initStationNames();

function normalizeCityName(city: string) {
  return city.replace(/市$/, '').replace(/县$/, '').replace(/区$/, '').replace(/特别行政区$/, '');
}

// 12306 Query Proxy Endpoint
app.get('/api/tickets', async (req, res) => {
  const { from, to, date } = req.query;
  
  if (!from || !to || !date) {
    return res.status(400).json({ error: 'Missing parameters' });
  }

  const fromCity = normalizeCityName(from as string);
  const toCity = normalizeCityName(to as string);

  const fromCode = stationNameToCode[fromCity] || stationNameToCode[fromCity + '站'] || stationNameToCode[from as string];
  const toCode = stationNameToCode[toCity] || stationNameToCode[toCity + '站'] || stationNameToCode[to as string];

  if (!fromCode || !toCode) {
    // If exact name not found, try to see if any key starts with this (basic fuzzy match)
    const fallbackFromCode = fromCode || Object.keys(stationNameToCode).find(k => k.includes(fromCity))?.let((k: string) => stationNameToCode[k]);
    const fallbackToCode = toCode || Object.keys(stationNameToCode).find(k => k.includes(toCity))?.let((k: string) => stationNameToCode[k]);

    if (!fallbackFromCode || !fallbackToCode) {
       return res.json({
          success: false,
          message: `无法精准识别城市名称: ${!fallbackFromCode ? fromCity : ''} ${!fallbackToCode ? toCity : ''}`,
          data: generateMockData(fromCity, toCity, date as string)
      });
    }
  }

  try {
    const url = `https://kyfw.12306.cn/otn/leftTicket/query?leftTicketDTO.train_date=${date}&leftTicketDTO.from_station=${fromCode}&leftTicketDTO.to_station=${toCode}&purpose_codes=ADULT`;
    const response = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Cookie': '_jc_save_fromStation=; _jc_save_toStation=; _jc_save_fromDate=;'
      },
      timeout: 10000
    });

    if (response.data && response.data.data && response.data.data.result) {
      const results = response.data.data.result;
      const parsed = results.map((item: string) => {
        const parts = item.split('|');
        return {
          id: parts[2] || Math.random().toString(36).substring(7),
          trainNumber: parts[3],
          fromStation: response.data.data.map?.[parts[6]] || parts[6],
          toStation: response.data.data.map?.[parts[7]] || parts[7],
          departureTime: parts[8],
          arrivalTime: parts[9],
          duration: parts[10],
          seats: {
            businessClass: parts[32] || parts[25] || '--',
            firstClass: parts[31] || '--',
            secondClass: parts[30] || '--',
            hardSleeper: parts[28] || '--',
            hardSeat: parts[29] || '--', 
            noSeat: parts[26] || '--',
          }
        };
      });

      return res.json({ success: true, isMock: false, data: parsed });
    } else {
        throw new Error("Invalid 12306 response structure");
    }
  } catch (error: any) {
    console.error("12306 API Error:", error.message);
    // Graceful fallback to mock data
    return res.json({
        success: true, // We succeed by returning mock data
        isMock: true,
        message: '12306接口请求受限，已自动为您启用模拟数据。',
        data: generateMockData(fromCity, toCity, date as string)
    });
  }
});

// A hack for object existence in TS without changing tsconfig definitions just in case let doesn't exist
declare global {
  interface Object {
    let<T, R>(this: T, block: (it: T) => R): R;
  }
}
Object.defineProperty(Object.prototype, "let", {
  value: function (block: any) {
    return block(this);
  },
  enumerable: false,
});


function generateMockData(from: string, to: string, date: string) {
    if (!from || !to) return [];
    const trains = [];
    for(let i = 1; i <= Math.floor(Math.random() * 8) + 3; i++) {
        let hour1 = Math.floor(Math.random() * 12) + 6;
        let min1 = Math.floor(Math.random() * 60);
        let durationHours = Math.floor(Math.random() * 8) + 2;
        let durationMins = Math.floor(Math.random() * 60);
        
        let d1Date = new Date(`2000-01-01T${hour1.toString().padStart(2, '0')}:${min1.toString().padStart(2, '0')}:00`);
        let d2Date = new Date(d1Date.getTime() + (durationHours * 60 + durationMins) * 60000);
        
        trains.push({
            id: `mock_${i}_${Math.random().toString(36).substring(7)}`,
            trainNumber: (Math.random() > 0.5 ? 'G' : 'D') + Math.floor(1000 + Math.random() * 8000),
            fromStation: `${from}站`,
            toStation: `${to}站`,
            departureTime: `${d1Date.getHours().toString().padStart(2, '0')}:${d1Date.getMinutes().toString().padStart(2, '0')}`,
            arrivalTime: `${d2Date.getHours().toString().padStart(2, '0')}:${d2Date.getMinutes().toString().padStart(2, '0')}`,
            duration: `${durationHours}小时${durationMins.toString().padStart(2, '0')}分`,
            seats: {
                businessClass: Math.random() > 0.7 ? '有' : '--',
                firstClass: Math.random() > 0.5 ? Math.floor(Math.random() * 20).toString() : '--',
                secondClass: Math.random() > 0.1 ? '有' : '无',
                hardSleeper: '--',
                hardSeat: '--',
                noSeat: '无'
            }
        });
    }
    return trains.sort((a,b) => a.departureTime.localeCompare(b.departureTime));
}

function generateStationMockData(station: string, date: string) {
    if (!station) return [];
    const trains = [];
    for(let i = 1; i <= Math.floor(Math.random() * 15) + 10; i++) {
        let isDeparture = Math.random() > 0.5;
        let hour = Math.floor(Math.random() * 18) + 6;
        let min = Math.floor(Math.random() * 60);
        let timeStr = `${hour.toString().padStart(2, '0')}:${min.toString().padStart(2, '0')}`;
        
        let targetStation = "某个远方城市" + i;
        if(isDeparture) {
             trains.push({
                trainNumber: `G${Math.floor(Math.random() * 9000) + 100}`,
                fromStation: station,
                toStation: targetStation,
                departureTime: timeStr,
                arrivalTime: '--:--',
                duration: '--:--',
                type: 'departure',
                status: '列车运行图调整，暂停发售'
             });
        } else {
             trains.push({
                trainNumber: `G${Math.floor(Math.random() * 9000) + 100}`,
                fromStation: targetStation,
                toStation: station,
                departureTime: '--:--',
                arrivalTime: timeStr,
                duration: '--:--',
                type: 'arrival',
                status: '列车运行图调整，暂停发售'
             });
        }
    }
    // Sort by time
    trains.sort((a, b) => {
        const timeA = a.type === 'departure' ? a.departureTime : a.arrivalTime;
        const timeB = b.type === 'departure' ? b.departureTime : b.arrivalTime;
        return timeA.localeCompare(timeB);
    });
    return trains;
}

app.get('/api/station-schedule', async (req, res) => {
    const { station, date } = req.query;
    if (!station) {
        return res.status(400).json({ error: 'Missing station parameter' });
    }
    return res.json({
        success: true,
        isMock: true,
        message: '车次查询功能目前使用模拟数据',
        data: generateStationMockData(station as string, date as string)
    });
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
