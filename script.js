document.addEventListener('DOMContentLoaded', () => {
    const STORAGE_KEY = 'leaveManagementData';
    const MAX_PTO_DAYS = 24;
    const DATE_RANGE_MONTHS_BEFORE = 2;
    const DATE_RANGE_MONTHS_AFTER = 5;

    const holidaysData = [
        { date: '2026-01-26', day: 'Monday', name: 'Republic Day', type: 'holiday' },
        { date: '2026-03-04', day: 'Wednesday', name: 'Holi', type: 'holiday' },
        { date: '2026-04-03', day: 'Friday', name: 'Good Friday', type: 'holiday' },
        { date: '2026-05-27', day: 'Wednesday', name: 'Eid-Ul-Zuha', type: 'holiday' },
        { date: '2026-06-24', day: 'Wednesday', name: 'Summer Break - 2026', type: 'holiday' },
        { date: '2026-06-25', day: 'Thursday', name: 'Summer Break - 2026', type: 'holiday' },
        { date: '2026-06-26', day: 'Friday', name: 'Summer Break - 2026', type: 'holiday' },
        { date: '2026-08-28', day: 'Friday', name: 'Raksha Bandhan', type: 'holiday' },
        { date: '2026-10-02', day: 'Friday', name: 'Gandhi Jayanti', type: 'holiday' },
        { date: '2026-10-20', day: 'Tuesday', name: 'Dussehra', type: 'holiday' },
        { date: '2026-11-09', day: 'Monday', name: 'Diwali', type: 'holiday' },
        { date: '2026-11-24', day: 'Tuesday', name: 'Gurunanak Jayanti', type: 'holiday' },
        { date: '2026-12-25', day: 'Friday', name: 'Christmas', type: 'holiday' },
        { date: '2026-12-30', day: 'Wednesday', name: 'Winter Break - 2026-2027', type: 'holiday' },
        { date: '2026-12-31', day: 'Thursday', name: 'Winter Break - 2026-2027', type: 'holiday' }
    ];

    let allEventsData = [...holidaysData];
    let currentYear = new Date().getFullYear();

    function initializeStorage() {
        const existingData = localStorage.getItem(STORAGE_KEY);
        if (!existingData) {
            const initialData = {
                leaveBalance: {
                    'Compensatory Off': {
                        available: 0,
                        booked: 0,
                        used: 0,
                        planned: 0
                    },
                    'My Day': {
                        available: 1,
                        booked: 0,
                        used: 0,
                        planned: 0
                    },
                    'Personal Time Off': {
                        available: MAX_PTO_DAYS,
                        booked: 0,
                        used: 0,
                        planned: 0,
                        maxAllowed: MAX_PTO_DAYS
                    }
                },
                leaveApplications: [],
                occasions: {
                    myBirthday: null,
                    wifeBirthday: null,
                    anniversary: null,
                    childBirthday: null
                }
            };
            localStorage.setItem(STORAGE_KEY, JSON.stringify(initialData));
        }
    }

    function getLeaveData() {
        const data = localStorage.getItem(STORAGE_KEY);
        return data ? JSON.parse(data) : null;
    }

    function saveLeaveData(data) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    }

    function formatDate(dateStr) {
        const date = new Date(dateStr);
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const day = String(date.getDate()).padStart(2, '0');
        const month = months[date.getMonth()];
        const year = date.getFullYear();
        return `${day}-${month}-${year}`;
    }

    function isHoliday(dateStr) {
        for (let i = 0; i < holidaysData.length; i++) {
            if (holidaysData[i].date === dateStr) {
                return true;
            }
        }
        return false;
    }


    function isDateInRange(dateStr) {
        const date = new Date(dateStr);
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const minDate = new Date(today);
        minDate.setMonth(minDate.getMonth() - DATE_RANGE_MONTHS_BEFORE);

        const maxDate = new Date(today);
        maxDate.setMonth(maxDate.getMonth() + DATE_RANGE_MONTHS_AFTER);

        return date >= minDate && date <= maxDate;
    }


    function calculateLeaveDays(startDate, endDate, isHalfDay) {
        if (isHalfDay) {
            const date = new Date(startDate);
            const day = date.getDay();
            const dateStr = date.toISOString().split('T')[0];
            if (day === 0 || day === 6 || isHoliday(dateStr)) return 0;
            return 0.5;
        }

        const start = new Date(startDate);
        const end = new Date(endDate);
        let count = 0;

        for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
            const day = d.getDay();
            const dateStr = d.toISOString().split('T')[0];
            if (day !== 0 && day !== 6 && !isHoliday(dateStr)) {
                count++;
            }
        }
        return count;
    }

    function validateLeaveApplication(leaveType, startDate, endDate, isHalfDay, occasion) {
        const errors = [];

        if (!isDateInRange(startDate)) {
            errors.push(`Start date must be within ${DATE_RANGE_MONTHS_BEFORE} months before and ${DATE_RANGE_MONTHS_AFTER} months after today.`);
        }
        if (!isDateInRange(endDate)) {
            errors.push(`End date must be within ${DATE_RANGE_MONTHS_BEFORE} months before and ${DATE_RANGE_MONTHS_AFTER} months after today.`);
        }

        if (new Date(endDate) < new Date(startDate)) {
            errors.push('End date must be after or equal to start date.');
        }

        if (leaveType === 'Personal Time Off') {
            const start = new Date(startDate);
            const end = new Date(endDate);
            for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
                const dateStr = d.toISOString().split('T')[0];
                if (isHoliday(dateStr)) {
                    errors.push('Personal Time Off cannot be applied on holidays. Please choose different dates.');
                    break;
                }
            }
        }

        if (leaveType === 'Personal Time Off') {
            const data = getLeaveData();
            const ptoBalance = data.leaveBalance['Personal Time Off'];
            const daysRequested = calculateLeaveDays(startDate, endDate, isHalfDay);

            if (ptoBalance.available < daysRequested) {
                errors.push(`Insufficient PTO balance. You have ${ptoBalance.available} days available, but requested ${daysRequested} days.`);
            }
        }

        if (leaveType === 'My Day') {
            if (!occasion) {
                errors.push('Please select an occasion for My Day leave.');
            }
            if (startDate !== endDate) {
                errors.push('My Day can only be for one day.');
            }

            const data = getLeaveData();
            const myDayBalance = data.leaveBalance['My Day'];
            if (myDayBalance.available <= 0) {
                errors.push('You can only avail My Day once per year.');
            }
        }

        if (isHalfDay && startDate !== endDate) {
            errors.push('Half day can only be applied for a single day.');
        }

        const data = getLeaveData();
        if (data && data.leaveApplications) {
            const newStart = new Date(startDate);
            const newEnd = new Date(endDate);

            const overlap = data.leaveApplications.find(app => {
                const appStart = new Date(app.startDate);
                const appEnd = new Date(app.endDate);

                return newStart <= appEnd && newEnd >= appStart;
            });

            if (overlap) {
                errors.push(`The selected dates overlap with an existing '${overlap.leaveType}' application during ${formatDate(overlap.startDate)} - ${formatDate(overlap.endDate)}. One day can only have one leave category.`);
            }
        }

        return errors;
    }

    function updateLeaveCards() {
        const data = getLeaveData();
        if (!data) return;

        const ptoBalance = data.leaveBalance['Personal Time Off'];
        if (document.getElementById('pto-available')) document.getElementById('pto-available').textContent = ptoBalance.available;
        if (document.getElementById('pto-booked')) document.getElementById('pto-booked').textContent = ptoBalance.booked;
        if (document.getElementById('pto-used')) document.getElementById('pto-used').textContent = ptoBalance.used;
        if (document.getElementById('pto-planned')) document.getElementById('pto-planned').textContent = ptoBalance.planned;

        const compBalance = data.leaveBalance['Compensatory Off'];
        if (document.getElementById('comp-available')) document.getElementById('comp-available').textContent = compBalance.available;
        if (document.getElementById('comp-booked')) document.getElementById('comp-booked').textContent = compBalance.booked;
        if (document.getElementById('comp-used')) document.getElementById('comp-used').textContent = compBalance.used;
        if (document.getElementById('comp-planned')) document.getElementById('comp-planned').textContent = compBalance.planned;

        const myDayBalance = data.leaveBalance['My Day'];
        if (document.getElementById('myday-available')) document.getElementById('myday-available').textContent = myDayBalance.available;
        if (document.getElementById('myday-booked')) document.getElementById('myday-booked').textContent = myDayBalance.booked;
        if (document.getElementById('myday-used')) document.getElementById('myday-used').textContent = myDayBalance.used;
        if (document.getElementById('myday-planned')) document.getElementById('myday-planned').textContent = myDayBalance.planned;

        const validCategories = ['Compensatory Off', 'My Day', 'Personal Time Off'];


        const uniqueBookedDays = new Set();

        if (data.leaveApplications) {
            data.leaveApplications.forEach(app => {
                if (new Date(app.startDate).getFullYear() === currentYear) {
                    const start = new Date(app.startDate);
                    const end = new Date(app.endDate);

                    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
                        const dayOfW = d.getDay();
                        const dateString = d.toISOString().split('T')[0];


                        if (dayOfW !== 0 && dayOfW !== 6 && !isHoliday(dateString)) {
                            uniqueBookedDays.add(dateString);
                        }
                    }
                }
            });
        }

        const totalBookedForYear = uniqueBookedDays.size;

        const totalUsed = validCategories.reduce((sum, cat) => {
            const balance = data.leaveBalance[cat];
            return sum + (balance ? balance.used : 0);
        }, 0);

        const bookedElement = document.getElementById('total-booked');
        const absentElement = document.getElementById('total-absent');

        if (bookedElement) {
            bookedElement.textContent = totalBookedForYear;
            bookedElement.parentElement.setAttribute('title', `Includes all leave entries for ${currentYear}`);
        }

        if (absentElement) {
            absentElement.textContent = totalUsed;
            absentElement.parentElement.setAttribute('title', 'Total days marked as absent/used');
        }
    }

    function addToUpcomingLeaves(application) {
        const days = splitLeaveIntoDays(application);

        days.forEach(dayItem => {
            const exists = allEventsData.some(item =>
                item.date === dayItem.date &&
                item.name === dayItem.name &&
                item.type === 'leave'
            );

            if (!exists) {
                allEventsData.push(dayItem);
            }
        });

        renderUpcomingHolidays('all');
        renderPastHolidays('all');
    }

    function splitLeaveIntoDays(application) {
        const days = [];
        const start = new Date(application.startDate);
        const end = new Date(application.endDate);

        for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
            const dayOfWeek = d.getDay();
            const dateStr = d.toISOString().split('T')[0];

            if (dayOfWeek === 0 || dayOfWeek === 6 || isHoliday(dateStr)) continue;

            const leaveItem = {
                date: dateStr,
                day: new Date(dateStr).toLocaleDateString('en-US', { weekday: 'long' }),
                name: `${application.leaveType}${application.isHalfDay ? ' (Half Day)' : ''}`,
                reason: application.reason,
                type: 'leave'
            };
            days.push(leaveItem);
        }
        return days;
    }

    const modal = document.getElementById('apply-leave-modal');
    const applyLeaveBtn = document.querySelector('.btn--primary');
    const closeBtn = document.getElementById('modal-close-btn');
    const cancelBtn = document.getElementById('modal-cancel-btn');
    const overlay = document.querySelector('.modal__overlay');
    const form = document.getElementById('apply-leave-form');
    const leaveTypeSelect = document.getElementById('leave-type');
    const halfDayCheckbox = document.getElementById('half-day-checkbox');
    const halfDayTypeContainer = document.getElementById('half-day-type-container');
    const occasionContainer = document.getElementById('occasion-container');
    const formErrors = document.getElementById('form-errors');
    const startDateInput = document.getElementById('start-date');
    const endDateInput = document.getElementById('end-date');

    function setDateConstraints() {
        const today = new Date();
        const minDate = new Date(today);
        minDate.setMonth(minDate.getMonth() - DATE_RANGE_MONTHS_BEFORE);

        const maxDate = new Date(today);
        maxDate.setMonth(maxDate.getMonth() + DATE_RANGE_MONTHS_AFTER);

        const minDateStr = minDate.toISOString().split('T')[0];
        const maxDateStr = maxDate.toISOString().split('T')[0];

        startDateInput.setAttribute('min', minDateStr);
        startDateInput.setAttribute('max', maxDateStr);

        endDateInput.setAttribute('min', minDateStr);
        endDateInput.setAttribute('max', maxDateStr);
    }

    leaveTypeSelect.addEventListener('change', (e) => {
        const endDateInput = document.getElementById('end-date');
        if (e.target.value === 'My Day') {
            occasionContainer.classList.remove('u-hidden');
            document.getElementById('occasion-select').setAttribute('required', 'required');

            if (startDateInput.value) {
                endDateInput.value = startDateInput.value;
            }
            endDateInput.setAttribute('readonly', 'readonly');
        } else {
            occasionContainer.classList.add('u-hidden');
            document.getElementById('occasion-select').removeAttribute('required');

            if (!document.getElementById('half-day-checkbox').checked) {
                endDateInput.removeAttribute('readonly');
            }
        }
    });

    halfDayCheckbox.addEventListener('change', (e) => {
        if (e.target.checked) {
            halfDayTypeContainer.classList.remove('u-hidden');
            if (startDateInput.value) {
                endDateInput.value = startDateInput.value;
                endDateInput.setAttribute('readonly', 'readonly');
            }
        } else {
            halfDayTypeContainer.classList.add('u-hidden');
            endDateInput.removeAttribute('readonly');
        }
    });

    startDateInput.addEventListener('change', (e) => {
        const selectedDate = e.target.value;
        if (selectedDate) {
            endDateInput.setAttribute('min', selectedDate);

            if (endDateInput.value && endDateInput.value < selectedDate) {
                endDateInput.value = selectedDate;
            }
        }

        if (halfDayCheckbox.checked || leaveTypeSelect.value === 'My Day') {
            endDateInput.value = selectedDate;
        }
    });

    if (applyLeaveBtn) {
        applyLeaveBtn.addEventListener('click', () => {
            modal.classList.add('modal--active');
            document.body.style.overflow = 'hidden';
            setDateConstraints();
        });
    }

    function closeModal() {
        modal.classList.remove('modal--active');
        document.body.style.overflow = 'auto';
        form.reset();
        formErrors.innerHTML = '';
        halfDayTypeContainer.classList.add('u-hidden');
        occasionContainer.classList.add('u-hidden');
        endDateInput.removeAttribute('readonly');
    }

    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    if (cancelBtn) cancelBtn.addEventListener('click', closeModal);
    if (overlay) overlay.addEventListener('click', closeModal);

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modal.classList.contains('modal--active')) {
            closeModal();
        }
    });

    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            formErrors.innerHTML = '';

            const leaveType = document.getElementById('leave-type').value;
            const startDate = document.getElementById('start-date').value;
            const endDate = document.getElementById('end-date').value;
            const leaveReason = document.getElementById('leave-reason').value;
            const isHalfDay = halfDayCheckbox.checked;
            const halfDayType = isHalfDay ? document.getElementById('half-day-type').value : null;
            const occasion = leaveType === 'My Day' ? document.getElementById('occasion-select').value : null;

            const errors = validateLeaveApplication(leaveType, startDate, endDate, isHalfDay, occasion);

            if (errors.length > 0) {
                formErrors.innerHTML = errors.map(err => `<div class="leave-form__error-message">${err}</div>`).join('');
                return;
            }

            const daysCount = calculateLeaveDays(startDate, endDate, isHalfDay);

            const application = {
                id: Date.now().toString(),
                leaveType,
                startDate,
                endDate,
                isHalfDay,
                halfDayType,
                occasion,
                reason: leaveReason,
                status: 'planned',
                daysCount,
                submittedAt: new Date().toISOString()
            };

            const data = getLeaveData();
            data.leaveApplications.push(application);

            const balance = data.leaveBalance[leaveType];
            balance.available -= daysCount;
            balance.booked += daysCount;
            balance.planned += daysCount;

            saveLeaveData(data);

            updateLeaveCards();
            addToUpcomingLeaves(application);

            const startDateObj = new Date(startDate);
            const endDateObj = new Date(endDate);

            const formData = new FormData();
            formData.append('entry.2026849418', leaveType);
            formData.append('entry.442358798_year', startDateObj.getFullYear());
            formData.append('entry.442358798_month', startDateObj.getMonth() + 1);
            formData.append('entry.442358798_day', startDateObj.getDate());
            formData.append('entry.1095810201_year', endDateObj.getFullYear());
            formData.append('entry.1095810201_month', endDateObj.getMonth() + 1);
            formData.append('entry.1095810201_day', endDateObj.getDate());
            formData.append('entry.394197906', leaveReason);

            try {
                await fetch('https://docs.google.com/forms/d/e/1FAIpQLScI8wp2oa4L-LHS2HXmicOHYBqYYH2WpLrlw6YiiRGjUGgJFA/formResponse', {
                    method: 'POST',
                    body: formData,
                    mode: 'no-cors'
                });

                alert(`Leave application submitted successfully!\n\nType: ${leaveType}\nDates: ${formatDate(startDate)} - ${formatDate(endDate)}\nDays: ${daysCount}${isHalfDay ? ' (Half Day)' : ''}`);
                closeModal();
            } catch (error) {
                console.error('Error submitting form:', error);
                alert('Leave saved locally, but there was an error submitting to Google Forms.');
                closeModal();
            }
        });
    }

    function renderUpcomingHolidays(filter = 'all') {
        const holidaysContainer = document.getElementById('upcoming-holidays-list');
        if (!holidaysContainer) return;

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        let filteredData = allEventsData.filter(item => {
            const itemDate = new Date(item.date);
            return itemDate >= today && itemDate.getFullYear() === currentYear;
        });

        if (filter === 'leaves') {
            filteredData = filteredData.filter(item => item.type === 'leave');
        } else if (filter === 'holidays') {
            filteredData = filteredData.filter(item => item.type === 'holiday');
        }

        filteredData.sort((a, b) => new Date(a.date) - new Date(b.date));

        holidaysContainer.innerHTML = '';

        if (filteredData.length === 0) {
            holidaysContainer.innerHTML = '<div class="holiday-item__empty">No upcoming events</div>';
            return;
        }

        filteredData.forEach(item => {
            const holidayItem = document.createElement('div');
            holidayItem.classList.add('holiday-item');

            if (item.type === 'leave' && item.reason) {
                holidayItem.innerHTML = `
                    <div class="holiday-item__date">${formatDate(item.date)}, ${item.day}</div>
                    <div class="holiday-item__name">
                        <img src="assets/calendar.svg" alt="Calendar" class="holiday-item__icon">
                        <span>${item.name}</span>
                    </div>
                    <div class="holiday-item__reason-col">${item.reason}</div>
                `;
            } else {
                const isNationalHoliday = item.type === 'holiday' && item.name === 'Gandhi Jayanti';
                const thirdColumn = isNationalHoliday ? '<div class="holiday-item__reason-col">National Holiday</div>' : '<div class="holiday-item__reason-col"></div>';
                holidayItem.innerHTML = `
                    <div class="holiday-item__date">${formatDate(item.date)}, ${item.day}</div>
                    <div class="holiday-item__name">
                        <img src="assets/calendar.svg" alt="Calendar" class="holiday-item__icon">
                        <span>${item.name}</span>
                    </div>
                    ${thirdColumn}
                `;
            }
            holidaysContainer.appendChild(holidayItem);
        });
    }

    function renderPastHolidays(filter = 'all') {
        const pastContainer = document.getElementById('past-holidays-list');
        if (!pastContainer) return;

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        let filteredData = allEventsData.filter(item => {
            const itemDate = new Date(item.date);
            return itemDate < today && itemDate.getFullYear() === currentYear;
        });

        if (filter === 'leaves') {
            filteredData = filteredData.filter(item => item.type === 'leave');
        } else if (filter === 'holidays') {
            filteredData = filteredData.filter(item => item.type === 'holiday');
        }

        filteredData.sort((a, b) => new Date(b.date) - new Date(a.date));

        pastContainer.innerHTML = '';

        if (filteredData.length === 0) {
            pastContainer.innerHTML = '<div class="holiday-item__empty">No past events</div>';
            return;
        }

        filteredData.forEach(item => {
            const holidayItem = document.createElement('div');
            holidayItem.classList.add('holiday-item');

            if (item.type === 'leave' && item.reason) {
                holidayItem.innerHTML = `
                    <div class="holiday-item__date">${formatDate(item.date)}, ${item.day}</div>
                    <div class="holiday-item__name">
                        <img src="assets/calendar.svg" alt="Calendar" class="holiday-item__icon">
                        <span>${item.name}</span>
                    </div>
                    <div class="holiday-item__reason-col">${item.reason}</div>
                `;
            } else {
                const isNationalHoliday = item.type === 'holiday' && item.name === 'Gandhi Jayanti';
                const thirdColumn = isNationalHoliday ? '<div class="holiday-item__reason-col">National Holiday</div>' : '<div class="holiday-item__reason-col"></div>';
                holidayItem.innerHTML = `
                    <div class="holiday-item__date">${formatDate(item.date)}, ${item.day}</div>
                    <div class="holiday-item__name">
                        <img src="assets/calendar.svg" alt="Calendar" class="holiday-item__icon">
                        <span>${item.name}</span>
                    </div>
                    ${thirdColumn}
                `;
            }
            pastContainer.appendChild(holidayItem);
        });
    }

    const filterDropdown = document.getElementById('holiday-filter');
    if (filterDropdown) {
        filterDropdown.addEventListener('change', (e) => {
            renderUpcomingHolidays(e.target.value);
        });
    }

    const pastFilterDropdown = document.getElementById('past-filter');
    if (pastFilterDropdown) {
        pastFilterDropdown.addEventListener('change', (e) => {
            renderPastHolidays(e.target.value);
        });
    }

    function loadSavedLeaves() {
        const data = getLeaveData();
        if (!data || !data.leaveApplications) return;

        data.leaveApplications.forEach(application => {
            const days = splitLeaveIntoDays(application);

            days.forEach(dayItem => {
                const exists = allEventsData.some(item =>
                    item.date === dayItem.date &&
                    item.name === dayItem.name &&
                    item.type === 'leave'
                );

                if (!exists) {
                    allEventsData.push(dayItem);
                }
            });
        });
    }

    function updateYearDisplay() {
        const yearRangeText = document.getElementById('year-range-text');
        if (yearRangeText) {
            yearRangeText.textContent = `01-Jan-${currentYear} - 31-Dec-${currentYear}`;
        }
    }

    function changeYear(direction) {
        currentYear += direction;
        updateYearDisplay();
        updateLeaveCards();
        renderUpcomingHolidays();
        renderPastHolidays();
    }

    const prevYearBtn = document.getElementById('prev-year-btn');
    const nextYearBtn = document.getElementById('next-year-btn');

    if (prevYearBtn) {
        prevYearBtn.addEventListener('click', () => {
            changeYear(-1);
        });
    }

    if (nextYearBtn) {
        nextYearBtn.addEventListener('click', () => {
            changeYear(1);
        });
    }

    function sanitizeLeaveData() {
        const data = getLeaveData();
        if (!data || !data.leaveApplications || data.leaveApplications.length === 0) return;

        data.leaveApplications.sort((a, b) => new Date(a.startDate) - new Date(b.startDate));

        let cleanedApplications = [];
        let hasChanges = false;

        for (const app of data.leaveApplications) {
            const appStart = new Date(app.startDate);
            const appEnd = new Date(app.endDate);

            const isOverlap = cleanedApplications.some(validApp => {
                const validStart = new Date(validApp.startDate);
                const validEnd = new Date(validApp.endDate);
                return appStart <= validEnd && appEnd >= validStart;
            });

            if (!isOverlap) {
                cleanedApplications.push(app);
            } else {

                const balance = data.leaveBalance[app.leaveType];
                if (balance) {
                    balance.available += app.daysCount;
                    balance.booked -= app.daysCount;
                    balance.planned -= app.daysCount;
                }
                hasChanges = true;
                console.log(`Removed overlapping leave: ${app.leaveType} on ${app.startDate}`);
            }
        }

        if (hasChanges) {
            data.leaveApplications = cleanedApplications;
            saveLeaveData(data);
            alert('System detected and removed duplicate/overlapping leave entries to ensure data integrity.');
        }
    }

    initializeStorage();
    sanitizeLeaveData();
    loadSavedLeaves();
    updateLeaveCards();
    renderUpcomingHolidays();
    renderPastHolidays();
    updateYearDisplay();

    function removeAllLeaves() {
        localStorage.removeItem(STORAGE_KEY);
        alert('All leave entries have been removed. The page will reload.');
        location.reload();
    }


   // removeAllLeaves();
});
