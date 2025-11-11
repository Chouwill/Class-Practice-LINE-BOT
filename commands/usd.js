import axios from 'axios'

export default async (event) => {
  console.log('usd')
  try {
    // 取得匯率
    const { data } = await axios.get('https://tw.rter.info/capi.php') // 利用解構取得data
    // 回覆
    console.log("美金匯率：",data.USDTWD.Exrate);

    const result = await event.reply(data.USDTWD.Exrate.toString())
    // 回覆成功
    // {
    //   sentMessages: []
    // }

    // 回覆失敗
    // {
    //   message: ''
    // }
    // console.log(result)
    if (result.message) {
      await event.reply('發生錯誤')
      console.log(result)
    }
  } catch (error) {
    console.log(error)
  }
}
