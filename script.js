document.addEventListener('DOMContentLoaded', () => {
    // --- VARIABLES ---
    const themeBtn = document.getElementById('theme-btn');
    const themeMenu = document.getElementById('theme-menu');
    const themeOptions = document.querySelectorAll('.theme-option');
    const body = document.body;
    const themeWrapper = document.querySelector('.theme-wrapper');
    
    // Stats Elements
    const statsBtn = document.getElementById('stats-btn');
    const statsModal = document.getElementById('stats-modal');
    const closeStatsBtn = document.getElementById('close-stats');
    const popMonthEl = document.getElementById('pop-month');
    const sharedBdayEl = document.getElementById('shared-bday');
    let bdayChart = null; // Store chart instance

    // --- THEME LOGIC ---
    const savedTheme = localStorage.getItem('birthdex-theme');
    if (savedTheme) body.className = savedTheme;

    themeBtn.addEventListener('click', (e) => { e.stopPropagation(); themeMenu.classList.toggle('hidden'); });
    document.addEventListener('click', (e) => { if (!themeWrapper.contains(e.target)) themeMenu.classList.add('hidden'); });

    themeOptions.forEach(option => {
        option.addEventListener('click', () => {
            const themeClass = option.dataset.theme;
            body.classList.remove('theme-hacker', 'theme-ocean', 'theme-mars');
            if (themeClass !== 'default') body.classList.add(themeClass);
            localStorage.setItem('birthdex-theme', body.className);
            themeMenu.classList.add('hidden');
            // Re-render chart if open to update colors
            if(!statsModal.classList.contains('hidden')) renderStats(); 
        });
    });

    // --- GOD MODE: PARALLAX ---
    const blob1 = document.getElementById('blob-1');
    const blob2 = document.getElementById('blob-2');
    document.addEventListener('mousemove', (e) => {
        const x = e.clientX / window.innerWidth;
        const y = e.clientY / window.innerHeight;
        if(blob1) blob1.style.transform = `translate(${x * -30}px, ${y * -30}px)`;
        if(blob2) blob2.style.transform = `translate(${x * 30}px, ${y * 30}px)`;
    });

    // --- DOM Elements ---
    const grid = document.getElementById('student-grid');
    const totalCountEl = document.getElementById('total-count');
    const nextCelebContainer = document.getElementById('next-celebration');
    const heroTitle = document.getElementById('hero-title');
    const searchInput = document.getElementById('search-input');
    const filterBtns = document.querySelectorAll('.filter-btn');
    const prevBtn = document.querySelector('.pagination button:first-of-type');
    const nextBtn = document.querySelector('.pagination button:last-of-type');
    const pageInfo = document.querySelector('.pagination span');

    // State
    let allStudents = [];       
    let currentDataset = [];    
    let currentPage = 1;
    const itemsPerPage = 12;    
    let carouselInterval;
    let carouselIndex = 0;

    const wishes = [ "Leveling up in the game of life today! 🎮", "Another year debugging the universe! 🚀", "Code compile on first try! ☕", "Shine on! ✨", "200 OK response! 💚", "Green commits only! 💻", "Infinite potential! 🌟", "Glowing brighter! ☀️", "Awesome community member! 🥂", "Growth and success! 📈", "Optimized joy! ⚡", "Breaking records! 🏆" ];
    function getRandomWish() { return wishes[Math.floor(Math.random() * wishes.length)]; }

    // --- STATS LOGIC (NEW) ---
    function analyzeStats() {
        const monthCounts = Array(12).fill(0);
        const dateCounts = {};

        allStudents.forEach(s => {
            const date = new Date(s.dob);
            monthCounts[date.getMonth()]++;
            
            const dateKey = `${date.toLocaleString('default', { month: 'short' })} ${date.getDate()}`;
            dateCounts[dateKey] = (dateCounts[dateKey] || 0) + 1;
        });

        // 1. Most Popular Month
        const maxMonthIndex = monthCounts.indexOf(Math.max(...monthCounts));
        const monthName = new Date(0, maxMonthIndex).toLocaleString('default', { month: 'long' });
        popMonthEl.innerText = `${monthName} (${monthCounts[maxMonthIndex]})`;

        // 2. Most Shared Date
        const maxDate = Object.keys(dateCounts).reduce((a, b) => dateCounts[a] > dateCounts[b] ? a : b);
        sharedBdayEl.innerText = `${maxDate} (${dateCounts[maxDate]} Students)`;

        return monthCounts;
    }

    function renderStats() {
        const monthCounts = analyzeStats();
        const ctx = document.getElementById('bdayChart').getContext('2d');
        
        // Get Theme Colors dynamically
        const styles = getComputedStyle(document.body);
        const accentColor = styles.getPropertyValue('--accent-purple').trim();
        const textColor = styles.getPropertyValue('--text-gray').trim();

        if (bdayChart) bdayChart.destroy(); // Clear old chart

        bdayChart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
                datasets: [{
                    label: '# of Birthdays',
                    data: monthCounts,
                    backgroundColor: [
                        'rgba(255, 99, 132, 0.7)',
                        'rgba(54, 162, 235, 0.7)',
                        'rgba(255, 206, 86, 0.7)',
                        'rgba(75, 192, 192, 0.7)',
                        'rgba(153, 102, 255, 0.7)',
                        'rgba(255, 159, 64, 0.7)',
                        'rgba(199, 199, 199, 0.7)',
                        'rgba(83, 102, 255, 0.7)',
                        'rgba(255, 99, 255, 0.7)', // Sep
                        accentColor,               // Oct (Uses Theme Color)
                        'rgba(60, 179, 113, 0.7)',
                        'rgba(238, 130, 238, 0.7)'
                    ],
                    borderColor: 'rgba(0,0,0,0.1)',
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { position: 'right', labels: { color: textColor } }
                }
            }
        });
    }

    // Modal Events
    statsBtn.addEventListener('click', () => {
        statsModal.classList.remove('hidden');
        renderStats();
    });
    closeStatsBtn.addEventListener('click', () => statsModal.classList.add('hidden'));
    statsModal.addEventListener('click', (e) => {
        if (e.target === statsModal) statsModal.classList.add('hidden');
    });

    // --- DATA FETCH ---
    async function fetchTrivia(month, day) {
        try {
            const response = await fetch(`https://numbersapi.com/${month}/${day}/date`);
            if (!response.ok) throw new Error('API Error');
            return await response.text();
        } catch (error) {
            const fallbacks = ["On this day, the stars aligned!", "A historic day!", "Many legends born today."];
            return fallbacks[Math.floor(Math.random() * fallbacks.length)];
        }
    }

    function getZodiacSign(dateString) {
        const date = new Date(dateString);
        const day = date.getDate();
        const month = date.getMonth() + 1;
        if ((month == 1 && day <= 19) || (month == 12 && day >= 22)) return { sign: "Capricorn", icon: "♑" };
        if ((month == 1 && day >= 20) || (month == 2 && day <= 18)) return { sign: "Aquarius", icon: "♒" };
        if ((month == 2 && day >= 19) || (month == 3 && day <= 20)) return { sign: "Pisces", icon: "♓" };
        if ((month == 3 && day >= 21) || (month == 4 && day <= 19)) return { sign: "Aries", icon: "♈" };
        if ((month == 4 && day >= 20) || (month == 5 && day <= 20)) return { sign: "Taurus", icon: "♉" };
        if ((month == 5 && day >= 21) || (month == 6 && day <= 20)) return { sign: "Gemini", icon: "♊" };
        if ((month == 6 && day >= 21) || (month == 7 && day <= 22)) return { sign: "Cancer", icon: "♋" };
        if ((month == 7 && day >= 23) || (month == 8 && day <= 22)) return { sign: "Leo", icon: "♌" };
        if ((month == 8 && day >= 23) || (month == 9 && day <= 22)) return { sign: "Virgo", icon: "♍" };
        if ((month == 9 && day >= 23) || (month == 10 && day <= 22)) return { sign: "Libra", icon: "♎" };
        if ((month == 10 && day >= 23) || (month == 11 && day <= 21)) return { sign: "Scorpio", icon: "♏" };
        if ((month == 11 && day >= 22) || (month == 12 && day <= 21)) return { sign: "Sagittarius", icon: "♐" };
        return { sign: "", icon: "🌟" };
    }

    function createAvatar(name, isLarge = false) {
        const names = name.split(' ');
        let initials = names[0][0];
        if (names.length > 1) initials += names[names.length - 1][0];
        initials = initials.toUpperCase();
        const charCode = initials.charCodeAt(0);
        const gradients = [ "linear-gradient(135deg, #f6d365 0%, #fda085 100%)", "linear-gradient(135deg, #84fab0 0%, #8fd3f4 100%)", "linear-gradient(135deg, #a18cd1 0%, #fbc2eb 100%)", "linear-gradient(135deg, #ff9a9e 0%, #fecfef 99%, #fecfef 100%)", "linear-gradient(135deg, #fbc2eb 0%, #a6c1ee 100%)", "linear-gradient(135deg, #e0c3fc 0%, #8ec5fc 100%)" ];
        const bg = gradients[charCode % gradients.length];
        const sizeClass = isLarge ? 'hero-avatar-large' : '';
        return `<div class="avatar-placeholder ${sizeClass}" style="background: ${bg}">${initials}</div>`;
    }

    fetch('data.json').then(r => r.json()).then(data => {
        allStudents = data.map(s => {
            const calculations = calculateDaysLeft(s.dob);
            const birthYear = new Date(s.dob).getFullYear();
            const turningAge = calculations.nextDate.getFullYear() - birthYear;
            const zodiac = getZodiacSign(s.dob);
            return { ...s, ...calculations, turningAge, zodiac };
        }).sort((a, b) => a.daysLeft - b.daysLeft);
        currentDataset = allStudents;
        initDashboard();
    });

    function initDashboard() {
        updateHeroSection();
        animateValue(totalCountEl, 0, allStudents.length, 1500);
        renderPage(1);
    }

    function updateHeroSection() {
        if (carouselInterval) clearInterval(carouselInterval);
        if (allStudents.length === 0) return;
        const todayBirthdays = allStudents.filter(s => s.daysLeft === 0);

        if (todayBirthdays.length > 0) {
            triggerConfetti();
            if(heroTitle) heroTitle.style.display = 'none';
            const renderBirthdayCard = (student) => {
                const personalWish = getRandomWish();
                const avatarHTML = createAvatar(student.name, true);
                nextCelebContainer.innerHTML = `
                    <div style="width: 100%;" class="animate-slide-in">
                        <h3 class="bday-title">Happy Birthday! 🎂</h3>
                        <p class="bday-subtitle">${personalWish}</p>
                        <div class="celebration-card">
                            ${avatarHTML}
                            <div class="hero-info">
                                <h4>${student.name}</h4>
                                <div class="meta-tags hero-tags"><span class="zodiac-tag">${student.zodiac.icon} ${student.zodiac.sign}</span><span class="age-tag">Turning ${student.turningAge}</span></div>
                                <p class="celebrating-text" style="margin-top:8px;">is celebrating today!</p>
                            </div>
                        </div>
                    </div>`;
                if(window.VanillaTilt) VanillaTilt.init(nextCelebContainer.querySelector('.celebration-card'), { max: 5, speed: 400, glare: true, "max-glare": 0.2 });
            };
            if (todayBirthdays.length > 1) {
                renderBirthdayCard(todayBirthdays[0]);
                carouselInterval = setInterval(() => {
                    carouselIndex = (carouselIndex + 1) % todayBirthdays.length;
                    renderBirthdayCard(todayBirthdays[carouselIndex]);
                }, 4000); 
            } else { renderBirthdayCard(todayBirthdays[0]); }
        } else {
            if(heroTitle) heroTitle.style.display = 'block';
            const next = allStudents[0]; 
            const avatarHTML = createAvatar(next.name, true);
            nextCelebContainer.innerHTML = `
                <div class="hero-content">
                    <div class="hero-profile">
                        ${avatarHTML}
                        <div class="hero-info">
                            <h4>${next.name}</h4>
                            <div class="meta-tags hero-tags"><span class="zodiac-tag">${next.zodiac.icon} ${next.zodiac.sign}</span><span class="age-tag">Turning ${next.turningAge}</span></div>
                        </div>
                    </div>
                    <div class="countdown-box"><div class="countdown-number">${next.daysLeft}</div><div class="countdown-label">DAYS LEFT</div></div>
                </div>`;
            if(window.VanillaTilt) VanillaTilt.init(nextCelebContainer.querySelector('.hero-content'), { max: 5, speed: 400, glare: true, "max-glare": 0.1 });
        }
    }

    function renderPage(page) {
        currentPage = page;
        const startIndex = (page - 1) * itemsPerPage;
        const endIndex = startIndex + itemsPerPage;
        const studentsForThisPage = currentDataset.slice(startIndex, endIndex);
        renderList(studentsForThisPage);
        updatePaginationControls();
        if(page > 1) document.querySelector('.list-header').scrollIntoView({ behavior: 'smooth' });
    }

    function updatePaginationControls() {
        const totalPages = Math.ceil(currentDataset.length / itemsPerPage);
        if (totalPages === 0) { pageInfo.innerText = "Page 0 of 0"; prevBtn.classList.add('disabled'); prevBtn.disabled = true; nextBtn.classList.add('disabled'); nextBtn.disabled = true; return; }
        pageInfo.innerText = `Page ${currentPage} of ${totalPages}`;
        if (currentPage === 1) { prevBtn.classList.add('disabled'); prevBtn.disabled = true; } else { prevBtn.classList.remove('disabled'); prevBtn.disabled = false; }
        if (currentPage === totalPages) { nextBtn.classList.add('disabled'); nextBtn.disabled = true; } else { nextBtn.classList.remove('disabled'); nextBtn.disabled = false; }
    }

    prevBtn.addEventListener('click', () => { if (currentPage > 1) renderPage(currentPage - 1); });
    nextBtn.addEventListener('click', () => { if (currentPage < Math.ceil(currentDataset.length / itemsPerPage)) renderPage(currentPage + 1); });

    function renderList(data) {
        grid.innerHTML = '';
        if (data.length === 0) {
            grid.innerHTML = `<div style="grid-column: 1 / -1; text-align: center; padding: 40px; color: var(--text-gray);"><div style="font-size: 3rem; margin-bottom: 10px;">🔍</div><h3>No students found</h3></div>`;
            return;
        }

        data.forEach((student, index) => {
            const card = document.createElement('div');
            card.className = 'student-card';
            card.style.animationDelay = `${index * 0.05}s`;
            card.onmousemove = e => { const rect = card.getBoundingClientRect(); card.style.setProperty("--mouse-x", `${e.clientX - rect.left}px`); card.style.setProperty("--mouse-y", `${e.clientY - rect.top}px`); };
            
            card.onclick = async () => {
                card.classList.toggle('flipped');
                const backFace = card.querySelector('.card-back');
                if (card.classList.contains('flipped') && !card.dataset.triviaLoaded) {
                    const date = new Date(student.dob);
                    backFace.innerHTML = '<div class="loading">Loading History...</div>';
                    const fact = await fetchTrivia(date.getMonth() + 1, date.getDate());
                    backFace.innerHTML = `<div class="trivia-title">On This Day</div><div class="trivia-text">${fact}</div>`;
                    card.dataset.triviaLoaded = "true";
                }
            };

            if(student.daysLeft === 0) { card.style.borderColor = "var(--accent-purple)"; card.style.boxShadow = "0 0 20px var(--accent-glow)"; }
            const avatarHTML = createAvatar(student.name);
            card.innerHTML = `
                <div class="card-inner">
                    <div class="card-front">
                        ${avatarHTML}
                        <div class="student-info">
                            <h4>${student.name}</h4>
                            <div class="meta-tags"><span class="zodiac-tag">${student.zodiac.icon} ${student.zodiac.sign}</span><span class="age-tag">Turn ${student.turningAge}</span></div>
                            <span class="roll-info">${student.year} | ${student.rollNo}</span>
                        </div>
                        <div class="date-badge"><div>📅 ${formatDate(student.nextDate)}</div><div class="days-left" style="${student.daysLeft === 0 ? 'color: var(--accent-purple); font-weight:bold;' : ''}">${student.daysLeft === 0 ? "TODAY! 🎉" : student.daysLeft + " Days"}</div></div>
                    </div>
                    <div class="card-back"></div>
                </div>`;
            grid.appendChild(card);
        });
        if(window.VanillaTilt) VanillaTilt.init(document.querySelectorAll(".student-card"), { max: 10, speed: 400, glare: true, "max-glare": 0.2, scale: 1.05 });
    }

    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelector('.filter-btn.active').classList.remove('active');
            btn.classList.add('active');
            const filterType = btn.dataset.filter;
            if (filterType === 'all') currentDataset = allStudents;
            else if (filterType === 'today') currentDataset = allStudents.filter(s => s.daysLeft === 0);
            else if (filterType === 'week') currentDataset = allStudents.filter(s => s.daysLeft >= 0 && s.daysLeft <= 7);
            else if (filterType === 'month') { const currentMonth = new Date().getMonth(); currentDataset = allStudents.filter(s => new Date(s.nextDate).getMonth() === currentMonth); }
            renderPage(1);
        });
    });

    let searchTimeout;
    searchInput.addEventListener('input', (e) => {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => {
            const term = e.target.value.toLowerCase();
            currentDataset = allStudents.filter(s => s.name.toLowerCase().includes(term) || s.rollNo.toLowerCase().includes(term));
            renderPage(1);
        }, 300); 
    });

    function animateValue(obj, start, end, duration) {
        let startTimestamp = null;
        const step = (timestamp) => {
            if (!startTimestamp) startTimestamp = timestamp;
            const progress = Math.min((timestamp - startTimestamp) / duration, 1);
            obj.innerHTML = Math.floor(progress * (end - start) + start);
            if (progress < 1) window.requestAnimationFrame(step);
        };
        window.requestAnimationFrame(step);
    }

    function calculateDaysLeft(dobString) {
        const today = new Date();
        today.setHours(0,0,0,0);
        const dob = new Date(dobString);
        let nextDate = new Date(today.getFullYear(), dob.getMonth(), dob.getDate());
        if (nextDate < today) nextDate.setFullYear(today.getFullYear() + 1);
        const diff = nextDate - today;
        const daysLeft = Math.ceil(diff / (1000 * 60 * 60 * 24));
        return { daysLeft, nextDate };
    }

    function formatDate(dateObj) { return new Date(dateObj).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }); }

    function triggerConfetti() {
        var duration = 3 * 1000;
        var animationEnd = Date.now() + duration;
        var defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 0 };
        function randomInOut(min, max) { return Math.random() * (max - min) + min; }
        var interval = setInterval(function() {
            var timeLeft = animationEnd - Date.now();
            if (timeLeft <= 0) return clearInterval(interval);
            var particleCount = 50 * (timeLeft / duration);
            confetti(Object.assign({}, defaults, { particleCount, origin: { x: randomInOut(0.1, 0.3), y: Math.random() - 0.2 } }));
            confetti(Object.assign({}, defaults, { particleCount, origin: { x: randomInOut(0.7, 0.9), y: Math.random() - 0.2 } }));
        }, 250);
    }
});