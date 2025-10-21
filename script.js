// データ管理
let entries = [];
let editingId = null;

// DOM要素
const entryForm = document.getElementById('entryForm');
const entryList = document.getElementById('entryList');
const totalIncomeEl = document.getElementById('totalIncome');
const totalExpenseEl = document.getElementById('totalExpense');
const balanceEl = document.getElementById('balance');
const typeExpenseRadio = document.getElementById('typeExpense');
const typeIncomeRadio = document.getElementById('typeIncome');
const categorySelect = document.getElementById('category');
const expenseCategories = document.getElementById('expenseCategories');
const incomeCategories = document.getElementById('incomeCategories');
const submitBtn = document.getElementById('submitBtn');
const cancelBtn = document.getElementById('cancelBtn');
const filterMonth = document.getElementById('filterMonth');
const filterType = document.getElementById('filterType');
const categoryStats = document.getElementById('categoryStats');

// 初期化
document.addEventListener('DOMContentLoaded', () => {
    loadEntries();
    setDefaultDate();
    updateSummary();
    renderEntries();
    updateCategoryStats();
    populateMonthFilter();
    setupEventListeners();
});

// イベントリスナー設定
function setupEventListeners() {
    // フォーム送信
    entryForm.addEventListener('submit', handleSubmit);

    // 種類変更時のカテゴリ切り替え
    typeExpenseRadio.addEventListener('change', updateCategoryOptions);
    typeIncomeRadio.addEventListener('change', updateCategoryOptions);

    // キャンセルボタン
    cancelBtn.addEventListener('click', cancelEdit);

    // フィルター変更
    filterMonth.addEventListener('change', renderEntries);
    filterType.addEventListener('change', renderEntries);
}

// デフォルト日付設定
function setDefaultDate() {
    const dateInput = document.getElementById('date');
    const today = new Date().toISOString().split('T')[0];
    dateInput.value = today;
}

// カテゴリオプション更新
function updateCategoryOptions() {
    const isExpense = typeExpenseRadio.checked;

    if (isExpense) {
        expenseCategories.style.display = '';
        incomeCategories.style.display = 'none';
        categorySelect.value = '食費';
    } else {
        expenseCategories.style.display = 'none';
        incomeCategories.style.display = '';
        categorySelect.value = '給与';
    }
}

// フォーム送信処理
function handleSubmit(e) {
    e.preventDefault();

    const type = document.querySelector('input[name="type"]:checked').value;
    const date = document.getElementById('date').value;
    const amount = parseFloat(document.getElementById('amount').value);
    const category = document.getElementById('category').value;
    const memo = document.getElementById('memo').value;

    const entry = {
        id: editingId || Date.now(),
        type,
        date,
        amount,
        category,
        memo,
        createdAt: editingId ? entries.find(e => e.id === editingId).createdAt : new Date().toISOString()
    };

    if (editingId) {
        // 編集モード
        const index = entries.findIndex(e => e.id === editingId);
        entries[index] = entry;
        editingId = null;
        submitBtn.textContent = '追加';
        cancelBtn.style.display = 'none';
    } else {
        // 新規追加
        entries.push(entry);
    }

    saveEntries();
    updateSummary();
    renderEntries();
    updateCategoryStats();
    populateMonthFilter();
    entryForm.reset();
    setDefaultDate();
    updateCategoryOptions();
}

// 編集
function editEntry(id) {
    const entry = entries.find(e => e.id === id);
    if (!entry) return;

    editingId = id;

    // フォームに値をセット
    document.getElementById(entry.type === 'expense' ? 'typeExpense' : 'typeIncome').checked = true;
    updateCategoryOptions();
    document.getElementById('date').value = entry.date;
    document.getElementById('amount').value = entry.amount;
    document.getElementById('category').value = entry.category;
    document.getElementById('memo').value = entry.memo;

    // ボタン表示変更
    submitBtn.textContent = '更新';
    cancelBtn.style.display = 'block';

    // フォームまでスクロール
    document.querySelector('.input-section').scrollIntoView({ behavior: 'smooth' });
}

// 編集キャンセル
function cancelEdit() {
    editingId = null;
    entryForm.reset();
    setDefaultDate();
    updateCategoryOptions();
    submitBtn.textContent = '追加';
    cancelBtn.style.display = 'none';
}

// 削除
function deleteEntry(id) {
    if (!confirm('本当に削除しますか?')) return;

    entries = entries.filter(e => e.id !== id);
    saveEntries();
    updateSummary();
    renderEntries();
    updateCategoryStats();
    populateMonthFilter();
}

// サマリー更新
function updateSummary() {
    const filteredEntries = getFilteredEntries();

    const totalIncome = filteredEntries
        .filter(e => e.type === 'income')
        .reduce((sum, e) => sum + e.amount, 0);

    const totalExpense = filteredEntries
        .filter(e => e.type === 'expense')
        .reduce((sum, e) => sum + e.amount, 0);

    const balance = totalIncome - totalExpense;

    totalIncomeEl.textContent = formatCurrency(totalIncome);
    totalExpenseEl.textContent = formatCurrency(totalExpense);
    balanceEl.textContent = formatCurrency(balance);
}

// エントリー一覧表示
function renderEntries() {
    const filteredEntries = getFilteredEntries();

    if (filteredEntries.length === 0) {
        entryList.innerHTML = `
            <div class="empty-state">
                <p>データがありません</p>
                <p>フィルター条件を変更するか、新しいデータを追加してください</p>
            </div>
        `;
        return;
    }

    // 日付でソート(新しい順)
    filteredEntries.sort((a, b) => new Date(b.date) - new Date(a.date));

    entryList.innerHTML = filteredEntries.map(entry => `
        <div class="entry-item ${entry.type}" data-id="${entry.id}">
            <div class="entry-date">${formatDate(entry.date)}</div>
            <div class="entry-details">
                <div class="entry-category">${entry.category}</div>
                ${entry.memo ? `<div class="entry-memo">${entry.memo}</div>` : ''}
            </div>
            <div class="entry-amount ${entry.type}">
                ${entry.type === 'expense' ? '-' : '+'}${formatCurrency(entry.amount)}
            </div>
            <div class="entry-actions">
                <button class="btn-icon btn-edit" onclick="editEntry(${entry.id})" title="編集">✏️</button>
                <button class="btn-icon btn-delete" onclick="deleteEntry(${entry.id})" title="削除">🗑️</button>
            </div>
        </div>
    `).join('');

    updateSummary();
}

// フィルター取得
function getFilteredEntries() {
    let filtered = [...entries];

    // 月フィルター
    const selectedMonth = filterMonth.value;
    if (selectedMonth !== 'all') {
        filtered = filtered.filter(e => e.date.substring(0, 7) === selectedMonth);
    }

    // 種類フィルター
    const selectedType = filterType.value;
    if (selectedType !== 'all') {
        filtered = filtered.filter(e => e.type === selectedType);
    }

    return filtered;
}

// 月フィルター更新
function populateMonthFilter() {
    const months = [...new Set(entries.map(e => e.date.substring(0, 7)))].sort().reverse();

    const currentSelection = filterMonth.value;

    filterMonth.innerHTML = '<option value="all">全期間</option>';

    months.forEach(month => {
        const option = document.createElement('option');
        option.value = month;
        option.textContent = formatMonth(month);
        filterMonth.appendChild(option);
    });

    // 選択を保持
    if (months.includes(currentSelection)) {
        filterMonth.value = currentSelection;
    }
}

// カテゴリ別集計
function updateCategoryStats() {
    const filteredEntries = getFilteredEntries();
    const stats = {};

    filteredEntries.forEach(entry => {
        if (!stats[entry.category]) {
            stats[entry.category] = {
                amount: 0,
                type: entry.type
            };
        }
        stats[entry.category].amount += entry.amount;
    });

    if (Object.keys(stats).length === 0) {
        categoryStats.innerHTML = '<div class="empty-state"><p>データがありません</p></div>';
        return;
    }

    // 金額でソート
    const sortedStats = Object.entries(stats).sort((a, b) => b[1].amount - a[1].amount);

    categoryStats.innerHTML = sortedStats.map(([category, data]) => `
        <div class="stat-item">
            <div class="stat-category">${category}</div>
            <div class="stat-amount">${formatCurrency(data.amount)}</div>
        </div>
    `).join('');
}

// ローカルストレージ保存
function saveEntries() {
    localStorage.setItem('kakeibo_entries', JSON.stringify(entries));
}

// ローカルストレージ読み込み
function loadEntries() {
    const saved = localStorage.getItem('kakeibo_entries');
    if (saved) {
        entries = JSON.parse(saved);
    }
}

// 日付フォーマット
function formatDate(dateStr) {
    const date = new Date(dateStr);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const weekdays = ['日', '月', '火', '水', '木', '金', '土'];
    const weekday = weekdays[date.getDay()];

    return `${year}/${month}/${day}(${weekday})`;
}

// 月フォーマット
function formatMonth(monthStr) {
    const [year, month] = monthStr.split('-');
    return `${year}年${month}月`;
}

// 通貨フォーマット
function formatCurrency(amount) {
    return `¥${amount.toLocaleString('ja-JP')}`;
}
