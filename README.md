# MapTravel 🗺️🚂

**MapTravel** 是一个基于地图可视化的智能旅行行程与列车规划系统。通过直观的交互式地图，用户可以通过点击或搜索自如地查阅各类出游节点（包括火车站、汽车站、机场及周边景点），配合 AI 智能路线规划能力，打造最省心、极致可视化的出行方案。

## ✨ 特性

- 🗺️ **交互地图可视化**: 采用 Leaflet 渲染高清交互式底图，直观展现城市方位、站点位置和规划连线。
- 🚉 **全类型站点聚合**: 利用 OSM 数据接口，支持点击地图动态查找周边的火车/高铁站、客运站、机场以及热门景点。
- 🤖 **AI 智能行程规划**: 集成了 AI 大语言模型，可根据您的出发地、中转站和目的地，自动出具包含时间、预估费用与换乘提示的最优定制路线。
- 🔍 **便捷的地点检索**: 右上角集成全局地点搜索，选中后在地图上高亮展示，且支持一件添加到您的出游清单。
- 📅 **可视化的出行清单**: 直观的行程弹窗管理面板，分类聚合你的打卡点和车站，方便核对和安排。

## 🚀 快速开始

### 前提条件

- [Node.js](https://nodejs.org/en) (建议 18.x 或以上版本)
- npm, yarn, 或 pnpm

### 安装与运行

1. **克隆项目到本地**
   ```bash
   git clone https://github.com/your-username/MapTravel.git
   cd MapTravel
   ```

2. **安装依赖**
   ```bash
   npm install
   # 或者使用 yarn / pnpm install
   ```

3. **启动开发服务器**
   ```bash
   npm run dev
   ```
   然后您即可在浏览器访问 `http://localhost:3000` 体验完整功能。

## 🛠️ 技术栈

- **构建与渲染**: [React](https://reactjs.org/) + [TypeScript](https://www.typescriptlang.org/) + [Vite](https://vitejs.dev/)
- **UI 与样式**: [Tailwind CSS](https://tailwindcss.com/)
- **地图引擎**: [React Leaflet](https://react-leaflet.js.org/) & [Leaflet](https://leafletjs.com/)
- **网络资源**: [Axios](https://axios-http.com/) / OSM Overpass API
- **图标**: [Lucide React](https://lucide.dev/)

## 🤝 参与贡献

我们始终欢迎各类反馈与建议！如果您有好的想法或找到 Bug，欢迎随时提交 Issue 或 Pull Request，一起让 MapTravel 变得更加强大有趣。

1. Fork 本仓库
2. 创建您的特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交您的修改 (`git commit -m 'feat: Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 发起对应的 Pull Request

## 📄 开源协议

本项目采用 MIT License。
