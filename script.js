document.addEventListener('DOMContentLoaded', () => {
    // --- 要素の取得 ---
    const ticketDateInput = document.getElementById('ticketDate');
    const parkingTicketFeeInput = document.getElementById('parkingTicketFee');
    const shopInputsContainer = document.getElementById('shopInputsContainer');
    const addShopButton = document.getElementById('addShopButton');
    const registerTicketButton = document.getElementById('registerTicketButton');
    const registeredTicketsSummaryBody = document.querySelector('#registeredTicketsSummary tbody');
    const totalRegisteredParkingFeeDisplay = document.getElementById('totalRegisteredParkingFee');
    const clearAllButton = document.getElementById('clearAllButton');

    const modal = document.getElementById('ticketDetailModal');
    const closeButton = document.querySelector('.close-button');
    const modalTicketNo = document.getElementById('modalTicketNo');
    const modalTicketDate = document.getElementById('modalTicketDate');
    const modalParkingFee = document.getElementById('modalParkingFee');
    const modalResultsTableBody = document.getElementById('modalResultsTableBody');
    const modalTotalBurdenAmount = document.getElementById('modalTotalBurdenAmount');


    // --- 設定値 ---
    const MAX_SHOPS = 6; // 自店舗を含む最大店舗数
    // 店舗A〜店舗Zのリストを生成
    const TENANT_LIST = Array.from({length: 26}, (_, i) => `店舗${String.fromCharCode(65 + i)}`);
    const SELF_TENANT_NAME = "店舗A"; // 今回のプロトタイプでは、デフォルトで「店舗A」を自店舗とする


    // --- グローバル変数 ---
    let shopRowsCount = 0; // 現在の店舗入力行の数
    // 登録された駐車券データを保存する配列。各要素はオブジェクトとして駐車券情報を保持します。
    let registeredTickets = [];
    let ticketCounter = 0; // 登録No.を管理するカウンター


    // --- ヘルパー関数 ---

    // 日付をYYYY-MM-DD形式で取得する関数
    function getTodayDateString() {
        const today = new Date();
        const year = today.getFullYear();
        const month = String(today.getMonth() + 1).padStart(2, '0'); // 月は0から始まるため+1
        const day = String(today.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    // 店舗選択プルダウンのオプションHTMLを生成する関数
    function generateShopOptions(selectedValue = '') {
        let optionsHtml = '<option value="">店舗を選択</option>';
        TENANT_LIST.forEach(tenant => {
            const selected = tenant === selectedValue ? 'selected' : '';
            optionsHtml += `<option value="${tenant}" ${selected}>${tenant}</option>`;
        });
        return optionsHtml;
    }

    // 店舗入力行を生成する関数
    function createShopInputRow(isSelfTenant = false, shopName = '', amount = '') {
        if (shopRowsCount >= MAX_SHOPS) {
            alert(`これ以上店舗は追加できません（最大${MAX_SHOPS}店舗）。`);
            return;
        }

        shopRowsCount++;
        const shopInputRow = document.createElement('div');
        shopInputRow.classList.add('shop-input-row');
        if (isSelfTenant) {
            shopInputRow.classList.add('self-tenant-row'); // 自店舗行用のクラス
        }

        shopInputRow.innerHTML = `
            <select class="shop-select" ${isSelfTenant ? 'disabled' : ''}>${generateShopOptions(shopName)}</select>
            <input type="number" class="shop-amount" value="${amount}" min="0">
            <span class="unit">円</span>
            <button type="button" class="remove-shop-btn" ${isSelfTenant ? 'style="display:none;"' : ''}>削除</button>
        `;
        shopInputsContainer.appendChild(shopInputRow);

        updateAddShopButtonState();
        return shopInputRow; // 作成した行を返す
    }

    // 「店舗を追加」ボタンの状態を更新する関数
    function updateAddShopButtonState() {
        if (shopRowsCount >= MAX_SHOPS) {
            addShopButton.disabled = true;
            addShopButton.textContent = `店舗を追加 (最大${MAX_SHOPS}店舗)`;
        } else {
            addShopButton.disabled = false;
            addShopButton.textContent = `店舗を追加 (あと${MAX_SHOPS - shopRowsCount}店舗)`;
        }
    }

    // ページロード時の初期化
    function initializeApp() {
        // 日付入力欄に本日をデフォルト設定
        ticketDateInput.value = getTodayDateString();

        // 自店舗の入力行を最初に生成
        // （プロトタイプのため、初期値として金額を設定）
        createShopInputRow(true, SELF_TENANT_NAME, '1000');
        updateAddShopButtonState();
    }

    // 登録サマリーテーブルを更新する関数
    function updateSummaryTable() {
        registeredTicketsSummaryBody.innerHTML = ''; // 一度クリア
        let totalParkingFees = 0;

        registeredTickets.forEach(ticket => {
            const row = registeredTicketsSummaryBody.insertRow();
            row.insertCell().textContent = ticket.id;
            row.insertCell().textContent = ticket.date;
            row.insertCell().textContent = `${ticket.parkingFee} 円`;
            row.insertCell().textContent = `${ticket.shopDetails.length} 店舗`; // 登録店舗数を表示
            const detailCell = row.insertCell();
            const detailButton = document.createElement('button');
            detailButton.textContent = '詳細を見る';
            detailButton.classList.add('btn', 'secondary-btn');
            detailButton.style.width = 'auto'; // テーブル内のボタンの幅を自動調整
            detailButton.style.marginTop = '0'; // テーブル内のボタンの余白を調整
            detailButton.style.padding = '5px 10px'; // ボタンのサイズを小さく
            detailButton.style.fontSize = '0.8em'; // ボタンのフォントサイズを小さく
            detailButton.addEventListener('click', () => showTicketDetails(ticket.id));
            detailCell.appendChild(detailButton);

            totalParkingFees += ticket.parkingFee;
        });
        totalRegisteredParkingFeeDisplay.textContent = `${totalParkingFees} 円`;
    }

    // 詳細モーダルを表示する関数
    function showTicketDetails(ticketId) {
        const ticket = registeredTickets.find(t => t.id === ticketId);
        if (ticket) {
            modalTicketNo.textContent = ticket.id;
            modalTicketDate.textContent = ticket.date;
            modalParkingFee.textContent = ticket.parkingFee;
            
            modalResultsTableBody.innerHTML = ''; // モーダル内のテーブルをクリア
            let modalCalculatedTotalBurden = 0;

            // 各店舗の按分結果を表示
            ticket.shopDetails.forEach(detail => {
                const row = modalResultsTableBody.insertRow();
                row.insertCell().textContent = detail.shopName;
                row.insertCell().textContent = `${detail.amount} 円`;
                row.insertCell().textContent = `${(detail.ratio * 100).toFixed(2)} %`;
                row.insertCell().textContent = `${detail.burdenAmount} 円`;
                modalCalculatedTotalBurden += detail.burdenAmount;
            });
            modalTotalBurdenAmount.textContent = `${modalCalculatedTotalBurden} 円`;

            modal.style.display = "block"; // モーダルを表示
        }
    }


    // --- イベントリスナーの設定 ---

    // 「店舗を追加」ボタン
    addShopButton.addEventListener('click', () => {
        createShopInputRow(false, '', '500'); // 他店舗を追加
    });

    // 「この駐車券を登録する」ボタン
    registerTicketButton.addEventListener('click', () => {
        const currentTicketDate = ticketDateInput.value;
        const currentParkingFee = parseFloat(parkingTicketFeeInput.value);

        // --- 入力値のバリデーション ---
        if (!currentTicketDate) {
            alert('日付を入力してください。');
            return;
        }
        if (isNaN(currentParkingFee) || currentParkingFee <= 0) {
            alert('有効な駐車サービス代金を入力してください。');
            return;
        }

        const shopData = [];
        let totalShopAmount = 0;
        let selfTenantIncluded = false; // 自店舗が含まれているかチェックするためのフラグ

        document.querySelectorAll('.shop-input-row').forEach(row => {
            const selectElement = row.querySelector('.shop-select');
            const amountInput = row.querySelector('.shop-amount');
            const shopName = selectElement.value;
            const amount = parseFloat(amountInput.value);

            // 店舗選択と金額入力のバリデーション
            if (!shopName) {
                alert('店舗が選択されていない行があります。');
                return; // 処理を中断
            }
            if (isNaN(amount) || amount < 0) {
                alert(`${shopName} の有効な買い上げ額を入力してください。`);
                return; // 処理を中断
            }

            // 自店舗が含まれているかチェック
            if (shopName === SELF_TENANT_NAME) {
                selfTenantIncluded = true;
            }

            shopData.push({ shopName, amount });
            totalShopAmount += amount;
        });

        if (shopData.length === 0) {
            alert('店舗の買い上げ額が入力されていません。');
            return;
        }
        if (totalShopAmount === 0) {
            alert('全ての店舗の買い上げ額が0円です。按分できません。');
            return;
        }
        if (!selfTenantIncluded) {
            alert(`自店舗（${SELF_TENANT_NAME}）の買い上げ額を必ず含めてください。`);
            return;
        }
        
        // --- 按分計算 ---
        const calculatedShopDetails = [];
        let provisionalTotalBurden = 0; // 仮の合計負担額（端数処理前）
        let finalTotalBurden = 0; // 端数処理後の最終的な合計負担額

        shopData.forEach(shop => {
            const ratio = shop.amount / totalShopAmount;
            const burdenAmount = currentParkingFee * ratio; // 小数点以下も含む
            calculatedShopDetails.push({
                shopName: shop.shopName,
                amount: shop.amount,
                ratio: ratio,
                burdenAmount: burdenAmount // まだ端数処理しない
            });
            provisionalTotalBurden += burdenAmount;
        });

        // --- 端数処理（差額を大きい金額の店舗から配分） ---
        // まず、各店舗の負担額を切り上げ、切り上げ後の合計を計算
        let roundedDetails = calculatedShopDetails.map(detail => {
            const roundedBurden = Math.floor(detail.burdenAmount); // まず切り捨て
            return { ...detail, roundedBurden: roundedBurden };
        });

        let currentSum = roundedDetails.reduce((sum, detail) => sum + detail.roundedBurden, 0);
        let remainingDifference = currentParkingFee - currentSum; // 残りの差額（例: 500 - 497 = 3）

        // 差額を埋めるために、元の小数点以下の値が大きい順に1円ずつ加算
        // 小数点以下の部分 (detail.burdenAmount - detail.roundedBurden) が大きい順にソート
        roundedDetails.sort((a, b) => 
            (b.burdenAmount - b.roundedBurden) - (a.burdenAmount - a.roundedBurden)
        );

        for (let i = 0; i < remainingDifference; i++) {
            roundedDetails[i].roundedBurden++; // 1円加算
        }
        
        // 最終的な計算結果を格納
        roundedDetails.forEach(detail => {
            finalTotalBurden += detail.roundedBurden;
            calculatedShopDetails[calculatedShopDetails.findIndex(d => d.shopName === detail.shopName)].burdenAmount = detail.roundedBurden;
        });
        
        // 確認用：合計が一致するか
        if (finalTotalBurden !== currentParkingFee) {
            console.error("按分計算後の合計負担額が駐車サービス代金と一致しません！", finalTotalBurden, currentParkingFee);
            // 非常に稀なケースだが、発生した場合の対処（例: 最後の店舗で調整）
            calculatedShopDetails[calculatedShopDetails.length - 1].burdenAmount += (currentParkingFee - finalTotalBurden);
        }
        // ここでfinalTotalBurdenを駐車券代金に合わせる
        finalTotalBurden = currentParkingFee;

        // --- 駐車券データの登録 ---
        ticketCounter++;
        registeredTickets.push({
            id: ticketCounter,
            date: currentTicketDate,
            parkingFee: currentParkingFee,
            shopDetails: calculatedShopDetails, // 按分結果を含む詳細データ
            totalBurden: finalTotalBurden // 最終的な合計負担額
        });

        // サマリーテーブルの更新
        updateSummaryTable();

        // フォームをリセットして次の入力に備える
        ticketDateInput.value = getTodayDateString(); // 日付は本日を維持
        parkingTicketFeeInput.value = '500'; // 初期値にリセット
        shopInputsContainer.innerHTML = ''; // 全ての店舗行をクリア
        shopRowsCount = 0; // カウンターをリセット
        createShopInputRow(true, SELF_TENANT_NAME, '1000'); // 自店舗行を再生成
        updateAddShopButtonState(); // ボタンの状態を更新

        alert(`駐車券 No.${ticketCounter} が登録されました！`);
    });

    // モーダル閉じるボタン
    closeButton.addEventListener('click', () => {
        modal.style.display = "none";
    });

    // モーダル背景クリックで閉じる
    window.addEventListener('click', (event) => {
        if (event.target == modal) {
            modal.style.display = "none";
        }
    });

    // 全てクリアボタン
    clearAllButton.addEventListener('click', () => {
        if (confirm("全ての登録データをクリアしますか？この操作は元に戻せません。")) {
            registeredTickets = [];
            ticketCounter = 0;
            registeredTicketsSummaryBody.innerHTML = '';
            totalRegisteredParkingFeeDisplay.textContent = '0 円';
            // フォームもリセット
            ticketDateInput.value = getTodayDateString();
            parkingTicketFeeInput.value = '500';
            shopInputsContainer.innerHTML = '';
            shopRowsCount = 0;
            createShopInputRow(true, SELF_TENANT_NAME, '1000');
            updateAddShopButtonState();
            alert("全てのデータがクリアされました。");
        }
    });


    // アプリ初期化実行
    initializeApp();
});