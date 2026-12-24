# 藍新金流正式串接說明

給接手的工程師。內容依藍新 MPG 技術串接手冊 1.1.1 版整理。**已經有更新的版本，正式串接前以藍新商店後台提供的最新手冊為準。** 目前的 Mockup 沒有連到藍新。

## 流程

1. 購買頁把資料送到後端。後端檢查登入狀態和目前價格，建立「待付款」訂單。
2. 後端用 HashKey、HashIV 加密交易資料，回傳表單，用 POST 把使用者帶到藍新。
   - 測試：`https://ccore.newebpay.com/MPG/mpg_gateway`
   - 正式：`https://core.newebpay.com/MPG/mpg_gateway`
3. 藍新在背景通知 `NotifyURL`。後端驗證後，訂單改為「已付款」並解鎖教材。
4. 藍新把使用者帶回 `ReturnURL`，顯示結果頁。

**一定要有後端。** HashKey 和 HashIV 只能放在伺服器，不能出現在 HTML 或 JS。金額由伺服器決定，不採用瀏覽器送來的數字。

## 參數

| 參數 | 設定 |
|---|---|
| `NotifyURL` | **訂單以這個通知為準**，驗證後才解鎖。同一個通知可能送來多次，重複處理也不能出錯 |
| `ReturnURL` | 只用來顯示結果，對應 `result.html`。它用 POST 送資料，靜態網頁收不到，要由後端接收後再轉到結果頁。不可以和 `NotifyURL` 相同 |
| `ClientBackURL` | 藍新頁面上的「返回」按鈕，對應購買頁 `index.html?from=…` |
| `CREDIT` | `1`，只啟用信用卡一次付清 |
| `TradeLimit` | 60–900 秒，超過視為失敗，對應「付款逾時」 |
| 訂單編號 | 英文、數字、底線，最長 30 字，不能重複。重新付款要換新編號，例如 `RS20270115_0001_2` |
| 商品名稱 | 最長 50 字，避免特殊符號。目前是「復活號 2027 完整教材」 |

測試環境的一次付清卡號是 `4000-2211-1111-1111`，有效期限和安全碼可任意填。

## 示意按鈕對應的正式事件

| 示意按鈕 | 正式事件 | 訂單狀態 |
|---|---|---|
| 付款成功 | `NotifyURL` 通知成功，且比使用者回到 `ReturnURL` 早 | 已付款 |
| 付款成功，但通知較慢 | 使用者先回到 `ReturnURL`，還沒收到 `NotifyURL` | 確認中 → 已付款 |
| 刷卡失敗 | 收到失敗結果 | 付款失敗 |
| 付款逾時 | 超過 `TradeLimit` | 付款失敗 |
| 返回商店 | 使用者按 `ClientBackURL` | 維持待付款 |

Mockup 的「確認中」一定會等到成功。正式版還要處理一直沒收到通知的情況：由後端向藍新查詢交易狀態，並訂出多久後改為失敗〔待確認：等待時間〕。

## `shared/store.js` 要換成後端 API 的函式

| 函式 | 後端要做的事 |
|---|---|
| `getSession`、`canView`、`requireMember` | 由伺服器確認身分，通過才送出教案、PDF 和影片。目前完整教案在 HTML 原始碼裡，`content/` 不能放到公開網址 |
| `getToday`、`getPricing` | 由伺服器時間決定價格 |
| `createOrder`、`retryPayment` | 重新檢查欄位、價格和重複購買，建立訂單並回傳藍新表單 |
| `applyPaymentResult`、`receiveNotifications` | 刪除，改由 `NotifyURL` 更新訂單 |
| `getOrder`、`listOrders`、`getOpenOrder` | 只回傳登入者自己的訂單。結果頁在「確認中」時每秒查一次，正式版可以放慢 |
| `listCoworkers`、`inviteCoworker`、`removeCoworker` | 寄邀請信、開通和移除權限 |
| `getPayment`、`setMockIdentity`、`setMockDate`、`signInDemo` | 刪除，只給示意和測試用 |

`newebpay-demo.html`、`flow.html`、`flow-images/`、`shared/devbar.js` 不要放到正式版。
