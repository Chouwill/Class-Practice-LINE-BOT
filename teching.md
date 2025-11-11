前置作業

1. npm init --yes //資料夾禁止中文名
2. npm i -D nodemon
3. npm i linebot dotenv axios
4. npm init @eslint/config@latest
   eslint選項
   ✔ What do you want to lint? · javascript
   ✔ How would you like to use ESLint? · problems
   ✔ What type of modules does your project use? · esm
   ✔ Which framework does your project use? · none
   ✔ Does your project use TypeScript? · No / Yes
   ✔ Where does your code run? · node
   ℹ The config that you've selected requires the following dependencies:

eslint, @eslint/js, globals
✔ Would you like to install them now? · No / Yes
✔ Which package manager do you want to use? · npm
☕️Installing...

added 78 packages, and audited 165 packages in 3s

41 packages are looking for funding
run `npm fund` for details

found 0 vulnerabilities
✔ Successfully created /Users/chouwill/泰山前端職訓/1111網頁動態技術/LINEBOT/eslint.config.mjs file.
chouwill@zhouweimingdeMacBook-Pro LINEBOT %

5.npm i -D eslint-config-prettier eslint-plugin-prettier prettier

LINE Message文件：https://developers.line.biz/en/reference/messaging-api/#message-common-properties

LINE卡片模板：https://developers.line.biz/flex-simulator/


food.json三種做法
1.直接用JSON
2.改成js,變成food.js,export default
3.使用const bubble = JSON.parse(JSON.stringify(template))

