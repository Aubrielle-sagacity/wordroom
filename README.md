# 词境 · 英语精讲

[打开学习网站](https://aubrielle-sagacity.github.io/wordroom/)

从课程库选课。点大单词练拼写，点正文里的英文查词，点喇叭听例句。课程资料里可以打开精讲和练习 PDF。

无需登录。生词、学习标记和填空进度只存在当前浏览器里，不跨设备同步。换设备前可从生词本导出词表，再在「补单词」里粘贴导入。共用浏览器时请用不同的浏览器用户配置。

## 本地运行

在仓库根目录执行 `python3 -m http.server 8000 --bind 127.0.0.1`，用浏览器打开 http://127.0.0.1:8000/ 。修改 src 后执行 `npm install` 和 `npm run build` 重新打包。

扩展词典来自 [ECDICT](https://github.com/skywind3000/ECDICT)，保留 [MIT 许可](lex/ECDICT-license.txt)。前端依赖许可见 [NOTICES.txt](NOTICES.txt)。
