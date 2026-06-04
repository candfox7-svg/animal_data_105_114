// Application Logic for Animal Shelter Statistics Dashboard

document.addEventListener('DOMContentLoaded', () => {
  // --- State Variables ---
  let currentYear = 105;
  let currentCounty = '新北市'; // or '全國'
  let sortKey = 'year';
  let sortAsc = false;
  let searchQuery = '';
  let playInterval = null;
  let chartInstance = null;

  // --- Element Selectors ---
  const yearSlider = document.getElementById('year-slider');
  const activeYearBadge = document.getElementById('active-year-badge');
  const activeCountyBadge = document.getElementById('active-county-badge');
  const countyGrid = document.getElementById('county-grid');
  const sliderLabelsContainer = document.getElementById('slider-labels');
  
  const valShelter = document.getElementById('val-shelter');
  const valAdopt = document.getElementById('val-adopt');
  const valAdoptRate = document.getElementById('val-adopt-rate');
  const valDeath = document.getElementById('val-death');
  const valDeathRate = document.getElementById('val-death-rate');
  const valHumane = document.getElementById('val-humane');
  const valHumaneRate = document.getElementById('val-humane-rate');
  
  const barValAdopt = document.getElementById('bar-val-adopt');
  const barValDeath = document.getElementById('bar-val-death');
  const barValHumane = document.getElementById('bar-val-humane');
  const barFillAdopt = document.getElementById('bar-fill-adopt');
  const barFillDeath = document.getElementById('bar-fill-death');
  const barFillHumane = document.getElementById('bar-fill-humane');

  const playBtn = document.getElementById('play-btn');
  const selectAllCountiesBtn = document.getElementById('select-all-counties-btn');
  const tableSearch = document.getElementById('table-search');
  const tableBody = document.getElementById('table-body');
  const tableHeaders = document.querySelectorAll('#data-table th');
  const tableDynamicTitle = document.getElementById('table-dynamic-title');

  // --- Data Initialization ---
  // Get all unique counties and years
  const counties = [...new Set(shelterData.map(d => d.county))].filter(c => c).sort();
  const years = [...new Set(shelterData.map(d => d.year))].sort((a, b) => a - b);

  // Set slider min/max
  const minYear = years[0];
  const maxYear = years[years.length - 1];
  yearSlider.min = minYear;
  yearSlider.max = maxYear;

  // Render County Buttons
  function renderCountyButtons() {
    countyGrid.innerHTML = '';
    counties.forEach(county => {
      const btn = document.createElement('button');
      btn.className = `county-btn ${county === currentCounty ? 'active' : ''}`;
      btn.textContent = county;
      btn.addEventListener('click', () => {
        currentCounty = county;
        updateActiveCountyUI();
        updateDashboard();
      });
      countyGrid.appendChild(btn);
    });
  }

  // Render Year Slider Labels
  function renderSliderLabels() {
    sliderLabelsContainer.innerHTML = '';
    years.forEach(yr => {
      const span = document.createElement('span');
      span.textContent = `${yr}年`;
      span.className = yr === currentYear ? 'active' : '';
      span.addEventListener('click', () => {
        currentYear = yr;
        yearSlider.value = yr;
        updateActiveYearUI();
        updateDashboard();
      });
      sliderLabelsContainer.appendChild(span);
    });
  }

  function updateActiveCountyUI() {
    // Update active badges
    activeCountyBadge.textContent = currentCounty;
    
    // Update buttons active class
    const buttons = countyGrid.querySelectorAll('.county-btn');
    buttons.forEach(btn => {
      if (btn.textContent === currentCounty) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });

    if (currentCounty === '全國') {
      selectAllCountiesBtn.classList.add('active');
      selectAllCountiesBtn.style.background = 'var(--color-primary)';
      selectAllCountiesBtn.style.color = '#fff';
    } else {
      selectAllCountiesBtn.classList.remove('active');
      selectAllCountiesBtn.style.background = '';
      selectAllCountiesBtn.style.color = '';
    }
  }

  function updateActiveYearUI() {
    activeYearBadge.textContent = `${currentYear} 年`;
    
    // Update slider label active class
    const labels = sliderLabelsContainer.querySelectorAll('span');
    labels.forEach(label => {
      if (label.textContent === `${currentYear}年`) {
        label.classList.add('active');
      } else {
        label.classList.remove('active');
      }
    });
  }

  // --- Animation Helper ---
  function animateValue(obj, start, end, duration, formatFn = val => val.toLocaleString()) {
    if (start === end) {
      obj.innerHTML = formatFn(end);
      return;
    }
    let startTimestamp = null;
    const step = (timestamp) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      const current = Math.floor(progress * (end - start) + start);
      obj.innerHTML = formatFn(current);
      if (progress < 1) {
        window.requestAnimationFrame(step);
      } else {
        obj.innerHTML = formatFn(end);
      }
    };
    window.requestAnimationFrame(step);
  }

  // --- Dashboard Calculation & Updates ---
  function updateDashboard() {
    let shelterCount = 0;
    let adoptCount = 0;
    let deathCount = 0;
    let humaneCount = 0;
    
    let adoptRate = 0;
    let deathRate = 0;
    let humaneRate = 0;

    if (currentCounty === '全國') {
      // Aggregate data across all counties for the selected year
      const yearRecords = shelterData.filter(d => d.year === currentYear);
      yearRecords.forEach(d => {
        shelterCount += d.shelter_count;
        adoptCount += d.adopt_count;
        deathCount += d.death_count;
        humaneCount += d.humane_count;
      });
      
      if (shelterCount > 0) {
        adoptRate = (adoptCount / shelterCount) * 100;
        deathRate = (deathCount / shelterCount) * 100;
        humaneRate = (humaneCount / shelterCount) * 100;
      }
    } else {
      // Get exact county-year record
      const record = shelterData.find(d => d.year === currentYear && d.county === currentCounty);
      if (record) {
        shelterCount = record.shelter_count;
        adoptCount = record.adopt_count;
        deathCount = record.death_count;
        humaneCount = record.humane_count;
        
        // Parse rates, fallback to calculation if needed
        adoptRate = parseFloat(record.adopt_rate.replace('%', '')) || 0;
        deathRate = parseFloat(record.death_rate.replace('%', '')) || 0;
        humaneRate = parseFloat(record.humane_rate.replace('%', '')) || 0;
      }
    }

    // Previous text numbers to animate
    const prevShelter = parseInt(valShelter.textContent.replace(/,/g, '')) || 0;
    const prevAdopt = parseInt(valAdopt.textContent.replace(/,/g, '')) || 0;
    const prevDeath = parseInt(valDeath.textContent.replace(/,/g, '')) || 0;
    const prevHumane = parseInt(valHumane.textContent.replace(/,/g, '')) || 0;

    // Trigger animations for primary metrics
    animateValue(valShelter, prevShelter, shelterCount, 400);
    animateValue(valAdopt, prevAdopt, adoptCount, 400);
    animateValue(valDeath, prevDeath, deathCount, 400);
    animateValue(valHumane, prevHumane, humaneCount, 400);

    // Update rates labels
    valAdoptRate.textContent = `${adoptRate.toFixed(2)}%`;
    valDeathRate.textContent = `${deathRate.toFixed(2)}%`;
    valHumaneRate.textContent = `${humaneRate.toFixed(2)}%`;

    // Update Distribution Info Card Progress bars
    barValAdopt.textContent = `${adoptRate.toFixed(2)}%`;
    barValDeath.textContent = `${deathRate.toFixed(2)}%`;
    barValHumane.textContent = `${humaneRate.toFixed(2)}%`;

    // Bound the width values between 0% and 100% just in case of data anomaly
    barFillAdopt.style.width = `${Math.min(Math.max(adoptRate, 0), 100)}%`;
    barFillDeath.style.width = `${Math.min(Math.max(deathRate, 0), 100)}%`;
    barFillHumane.style.width = `${Math.min(Math.max(humaneRate, 0), 100)}%`;

    // Update charts & table data
    updateChart();
    updateTable();
  }

  // --- Historical Trend Chart Rendering ---
  function updateChart() {
    const yearsLabels = years.map(y => `${y}年`);
    
    // Datasets
    const shelterTrend = [];
    const adoptTrend = [];
    const deathTrend = [];
    const humaneTrend = [];

    years.forEach(yr => {
      if (currentCounty === '全國') {
        let sc = 0, ac = 0, dc = 0, hc = 0;
        shelterData.filter(d => d.year === yr).forEach(d => {
          sc += d.shelter_count;
          ac += d.adopt_count;
          dc += d.death_count;
          hc += d.humane_count;
        });
        shelterTrend.push(sc);
        adoptTrend.push(ac);
        deathTrend.push(dc);
        humaneTrend.push(hc);
      } else {
        const record = shelterData.find(d => d.year === yr && d.county === currentCounty);
        shelterTrend.push(record ? record.shelter_count : 0);
        adoptTrend.push(record ? record.adopt_count : 0);
        deathTrend.push(record ? record.death_count : 0);
        humaneTrend.push(record ? record.humane_count : 0);
      }
    });

    if (chartInstance) {
      chartInstance.destroy();
    }

    const ctx = document.getElementById('trendChart').getContext('2d');
    chartInstance = new Chart(ctx, {
      type: 'line',
      data: {
        labels: yearsLabels,
        datasets: [
          {
            label: '收容隻數',
            data: shelterTrend,
            borderColor: '#f59e0b',
            backgroundColor: 'rgba(245, 158, 11, 0.1)',
            borderWidth: 3,
            tension: 0.3,
            fill: true
          },
          {
            label: '認領養數',
            data: adoptTrend,
            borderColor: '#10b981',
            backgroundColor: 'rgba(16, 185, 129, 0.1)',
            borderWidth: 3,
            tension: 0.3,
            fill: true
          },
          {
            label: '所內死亡數',
            data: deathTrend,
            borderColor: '#ef4444',
            backgroundColor: 'rgba(239, 68, 68, 0.05)',
            borderWidth: 2,
            tension: 0.3,
            borderDash: [5, 5]
          },
          {
            label: '人道處理數',
            data: humaneTrend,
            borderColor: '#a855f7',
            backgroundColor: 'rgba(168, 85, 247, 0.05)',
            borderWidth: 2,
            tension: 0.3,
            borderDash: [3, 3]
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'top',
            labels: {
              color: '#94a3b8',
              font: {
                family: 'Outfit, Noto Sans TC',
                size: 12,
                weight: '600'
              }
            }
          },
          tooltip: {
            mode: 'index',
            intersect: false,
            padding: 12,
            backgroundColor: 'rgba(15, 23, 42, 0.95)',
            titleColor: '#fff',
            titleFont: { family: 'Outfit, Noto Sans TC', weight: 'bold' },
            bodyFont: { family: 'Outfit, Noto Sans TC' },
            borderColor: 'rgba(255,255,255,0.1)',
            borderWidth: 1
          }
        },
        scales: {
          x: {
            grid: {
              color: 'rgba(255, 255, 255, 0.05)'
            },
            ticks: {
              color: '#94a3b8',
              font: { family: 'Outfit, Noto Sans TC' }
            }
          },
          y: {
            grid: {
              color: 'rgba(255, 255, 255, 0.05)'
            },
            ticks: {
              color: '#94a3b8',
              font: { family: 'Outfit, Noto Sans TC' }
            }
          }
        }
      }
    });
  }

  // --- Detailed Table Handling ---
  function updateTable() {
    // Generate records list
    let records = [...shelterData];

    // Filter by search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      records = records.filter(d => 
        d.county.toLowerCase().includes(q) || 
        d.year.toString().includes(q)
      );
    }

    // Sort records
    records.sort((a, b) => {
      let valA = a[sortKey];
      let valB = b[sortKey];

      // Parse percentage to numbers for sorting
      if (typeof valA === 'string' && valA.endsWith('%')) {
        valA = parseFloat(valA.replace('%', '')) || 0;
        valB = parseFloat(valB.replace('%', '')) || 0;
      }

      if (valA < valB) return sortAsc ? -1 : 1;
      if (valA > valB) return sortAsc ? 1 : -1;
      return 0;
    });

    tableDynamicTitle.textContent = `收容數據明細表 (已載入 ${records.length} 筆記錄)`;

    // Render table rows
    tableBody.innerHTML = '';
    records.forEach(r => {
      const tr = document.createElement('tr');
      
      // Highlight currently selected row
      if (r.year === currentYear && r.county === currentCounty) {
        tr.className = 'highlighted';
      }

      tr.innerHTML = `
        <td>${r.year} 年</td>
        <td><strong>${r.county}</strong></td>
        <td>${r.shelter_count.toLocaleString()} 隻</td>
        <td>${r.adopt_count.toLocaleString()} 隻</td>
        <td><span class="rate-badge-adopt">${r.adopt_rate}</span></td>
        <td>${r.humane_count.toLocaleString()} 隻</td>
        <td><span class="rate-badge-humane">${r.humane_rate}</span></td>
        <td>${r.death_count.toLocaleString()} 隻</td>
        <td><span class="rate-badge-death">${r.death_rate}</span></td>
      `;

      // Allow quick row-click select county and year
      tr.style.cursor = 'pointer';
      tr.addEventListener('click', () => {
        currentYear = r.year;
        currentCounty = r.county;
        yearSlider.value = r.year;
        updateActiveYearUI();
        updateActiveCountyUI();
        updateDashboard();
      });

      tableBody.appendChild(tr);
    });
  }

  // --- Event Listeners setup ---

  // Year Range Slider
  yearSlider.addEventListener('input', (e) => {
    currentYear = parseInt(e.target.value);
    updateActiveYearUI();
    updateDashboard();
  });

  // Play Autoloop through years
  playBtn.addEventListener('click', () => {
    if (playInterval) {
      clearInterval(playInterval);
      playInterval = null;
      playBtn.textContent = '▶ 自動播放年份';
      playBtn.style.background = '';
    } else {
      playBtn.textContent = '⏸ 停止播放';
      playBtn.style.background = '#e11d48'; // Rose color for active stop button
      playInterval = setInterval(() => {
        currentYear += 1;
        if (currentYear > maxYear) {
          currentYear = minYear;
        }
        yearSlider.value = currentYear;
        updateActiveYearUI();
        updateDashboard();
      }, 1500);
    }
  });

  // National view button
  selectAllCountiesBtn.addEventListener('click', () => {
    currentCounty = '全國';
    updateActiveCountyUI();
    updateDashboard();
  });

  // Table Search input
  tableSearch.addEventListener('input', (e) => {
    searchQuery = e.target.value;
    updateTable();
  });

  // Table Sorting headers click handlers
  tableHeaders.forEach(th => {
    th.addEventListener('click', () => {
      const key = th.getAttribute('data-sort');
      if (sortKey === key) {
        sortAsc = !sortAsc;
      } else {
        sortKey = key;
        sortAsc = true;
      }
      
      // Update header indicators
      tableHeaders.forEach(h => {
        if (h === th) {
          h.classList.add('sort-active');
        } else {
          h.classList.remove('sort-active');
        }
      });
      
      updateTable();
    });
  });

  // Initial Load
  renderCountyButtons();
  renderSliderLabels();
  updateDashboard();
});
