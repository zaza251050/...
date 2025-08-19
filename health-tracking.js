// Global variables
let currentUser = {
    id: 1, // Default user ID for demo
    name: 'ผู้ใช้',
    email: 'user@example.com'
};



// โหลดบันทึกสุขภาพ
async function loadHealthLogs() {
    try {
        const filterStartDate = document.getElementById('filterStartDate').value;
        const filterEndDate = document.getElementById('filterEndDate').value;
        
        let url = 'health_logs.php?summary=true';
        const params = [];
        
        if (filterStartDate && filterEndDate) {
            params.push(`start_date=${filterStartDate}`, `end_date=${filterEndDate}`);
        }
        
        if (params.length > 0) {
            url += '&' + params.join('&');
        }
        
        const response = await fetch(url);
        const summary = await response.json();
        
        updateSummary(summary);
        
        // โหลดข้อมูลตาราง
        url = 'health_logs.php';
        if (params.length > 0) {
            url += '?' + params.join('&');
        }
        
        const tableResponse = await fetch(url);
        const logs = await tableResponse.json();
        
        displayHealthTable(logs);
    } catch (error) {
        console.error('Error loading health logs:', error);
        showNotification('เกิดข้อผิดพลาดในการโหลดข้อมูล', 'error');
    }
}

// อัปเดตสรุป
function updateSummary(summary) {
    document.getElementById('totalRecords').textContent = summary.total_records;
    
    if (summary.latest_weight !== null) {
        document.getElementById('latestWeight').textContent = summary.latest_weight.toFixed(1);
    } else {
        document.getElementById('latestWeight').textContent = '-';
    }
    
    if (summary.weight_change !== null) {
        const change = summary.weight_change;
        const changeText = change > 0 ? `+${change.toFixed(1)}` : change.toFixed(1);
        document.getElementById('weightChange').textContent = changeText;
        document.getElementById('weightChange').className = change > 0 ? 'stat-value positive' : 'stat-value negative';
    } else {
        document.getElementById('weightChange').textContent = '-';
        document.getElementById('weightChange').className = 'stat-value';
    }
    
    if (summary.average_weight !== null) {
        document.getElementById('avgWeight').textContent = summary.average_weight.toFixed(1);
    } else {
        document.getElementById('avgWeight').textContent = '-';
    }
}

// แสดงตารางสุขภาพ
function displayHealthTable(logs) {
    const tbody = document.getElementById('healthTableBody');
    tbody.innerHTML = '';
    
    if (logs.length === 0) {
        tbody.innerHTML = '<tr><td colspan="10" class="no-data">ยังไม่มีบันทึกสุขภาพ</td></tr>';
        return;
    }
    
    logs.forEach(log => {
        const row = document.createElement('tr');
        
        const thaiDate = new Date(log.log_date).toLocaleDateString('th-TH');
        const bloodPressure = log.blood_pressure_systolic && log.blood_pressure_diastolic ? 
            `${log.blood_pressure_systolic}/${log.blood_pressure_diastolic}` : '-';
        
        const moodText = {
            'excellent': 'ยอดเยี่ยม',
            'good': 'ดี',
            'neutral': 'ปกติ',
            'bad': 'ไม่ดี',
            'terrible': 'แย่มาก'
        }[log.mood] || '-';
        
        row.innerHTML = `
            <td>${thaiDate}</td>
            <td>${log.weight ? log.weight.toFixed(1) : '-'}</td>
            <td>${log.body_fat_percentage ? log.body_fat_percentage.toFixed(1) : '-'}</td>
            <td>${log.muscle_mass ? log.muscle_mass.toFixed(1) : '-'}</td>
            <td>${bloodPressure}</td>
            <td>${log.heart_rate || '-'}</td>
            <td>${log.sleep_hours ? log.sleep_hours.toFixed(1) : '-'}</td>
            <td>${log.water_intake_liters ? log.water_intake_liters.toFixed(1) : '-'}</td>
            <td>${moodText}</td>
            <td>
                <button onclick="editHealthLog(${log.id})" class="btn btn-sm btn-secondary">
                    <i class="fas fa-edit"></i>
                </button>
                <button onclick="deleteHealthLog(${log.id})" class="btn btn-sm btn-danger">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        `;
        
        tbody.appendChild(row);
    });
}

// บันทึกสุขภาพ
async function saveHealth(formData) {
    try {
        const response = await fetch('health_logs.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                log_date: formData.get('logDate'),
                weight: formData.get('weight') ? parseFloat(formData.get('weight')) : null,
                body_fat_percentage: formData.get('bodyFatPercentage') ? parseFloat(formData.get('bodyFatPercentage')) : null,
                muscle_mass: formData.get('muscleMass') ? parseFloat(formData.get('muscleMass')) : null,
                blood_pressure_systolic: formData.get('bloodPressureSystolic') ? parseInt(formData.get('bloodPressureSystolic')) : null,
                blood_pressure_diastolic: formData.get('bloodPressureDiastolic') ? parseInt(formData.get('bloodPressureDiastolic')) : null,
                heart_rate: formData.get('heartRate') ? parseInt(formData.get('heartRate')) : null,
                sleep_hours: formData.get('sleepHours') ? parseFloat(formData.get('sleepHours')) : null,
                water_intake_liters: formData.get('waterIntakeLiters') ? parseFloat(formData.get('waterIntakeLiters')) : null,
                mood: formData.get('mood') || null,
                notes: formData.get('notes') || ''
            })
        });
        
        const result = await response.json();
        
        if (result.error) {
            showNotification(result.error, 'error');
        } else {
            showNotification(result.message, 'success');
            document.getElementById('healthForm').reset();
            loadHealthLogs();
        }
    } catch (error) {
        console.error('Error saving health log:', error);
        showNotification('เกิดข้อผิดพลาดในการบันทึก', 'error');
    }
}

// แก้ไขบันทึกสุขภาพ
async function editHealthLog(logId) {
    try {
        const response = await fetch(`health_logs.php?id=${logId}`);
        const log = await response.json();
        
        if (log.error) {
            showNotification(log.error, 'error');
            return;
        }
        
        // เติมข้อมูลในฟอร์ม
        document.getElementById('editId').value = log.id;
        document.getElementById('editWeight').value = log.weight || '';
        document.getElementById('editBodyFatPercentage').value = log.body_fat_percentage || '';
        document.getElementById('editMuscleMass').value = log.muscle_mass || '';
        document.getElementById('editHeartRate').value = log.heart_rate || '';
        document.getElementById('editBloodPressureSystolic').value = log.blood_pressure_systolic || '';
        document.getElementById('editBloodPressureDiastolic').value = log.blood_pressure_diastolic || '';
        document.getElementById('editSleepHours').value = log.sleep_hours || '';
        document.getElementById('editWaterIntakeLiters').value = log.water_intake_liters || '';
        document.getElementById('editMood').value = log.mood || '';
        document.getElementById('editNotes').value = log.notes || '';
        
        // เปิด modal
        document.getElementById('editModal').style.display = 'block';
        
    } catch (error) {
        console.error('Error loading health log for edit:', error);
        showNotification('เกิดข้อผิดพลาดในการโหลดข้อมูล', 'error');
    }
}

// อัปเดตบันทึกสุขภาพ
async function updateHealthLog(formData) {
    const logId = document.getElementById('editId').value;
    
    try {
        const response = await fetch(`health_logs.php?id=${logId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                weight: formData.get('editWeight') ? parseFloat(formData.get('editWeight')) : null,
                body_fat_percentage: formData.get('editBodyFatPercentage') ? parseFloat(formData.get('editBodyFatPercentage')) : null,
                muscle_mass: formData.get('editMuscleMass') ? parseFloat(formData.get('editMuscleMass')) : null,
                blood_pressure_systolic: formData.get('editBloodPressureSystolic') ? parseInt(formData.get('editBloodPressureSystolic')) : null,
                blood_pressure_diastolic: formData.get('editBloodPressureDiastolic') ? parseInt(formData.get('editBloodPressureDiastolic')) : null,
                heart_rate: formData.get('editHeartRate') ? parseInt(formData.get('editHeartRate')) : null,
                sleep_hours: formData.get('editSleepHours') ? parseFloat(formData.get('editSleepHours')) : null,
                water_intake_liters: formData.get('editWaterIntakeLiters') ? parseFloat(formData.get('editWaterIntakeLiters')) : null,
                mood: formData.get('editMood') || null,
                notes: formData.get('editNotes') || ''
            })
        });
        
        const result = await response.json();
        
        if (result.error) {
            showNotification(result.error, 'error');
        } else {
            showNotification(result.message, 'success');
            closeEditModal();
            loadHealthLogs();
        }
    } catch (error) {
        console.error('Error updating health log:', error);
        showNotification('เกิดข้อผิดพลาดในการอัปเดต', 'error');
    }
}

// ลบบันทึกสุขภาพ
async function deleteHealthLog(logId) {
    if (!confirm('คุณแน่ใจหรือไม่ที่จะลบบันทึกนี้?')) {
        return;
    }
    
    try {
        const response = await fetch(`health_logs.php?id=${logId}`, {
            method: 'DELETE'
        });
        
        const result = await response.json();
        
        if (result.error) {
            showNotification(result.error, 'error');
        } else {
            showNotification(result.message, 'success');
            loadHealthLogs();
        }
    } catch (error) {
        console.error('Error deleting health log:', error);
        showNotification('เกิดข้อผิดพลาดในการลบ', 'error');
    }
}

// ล้างตัวกรอง
function clearFilters() {
    document.getElementById('filterStartDate').value = '';
    document.getElementById('filterEndDate').value = '';
    loadHealthLogs();
}

// ปิด modal แก้ไข
function closeEditModal() {
    document.getElementById('editModal').style.display = 'none';
    document.getElementById('editForm').reset();
}

// แสดงการแจ้งเตือน
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.remove();
    }, 3000);
}

// Event Listeners
document.addEventListener('DOMContentLoaded', function() {
    // ตั้งค่าวันที่เริ่มต้นเป็นวันนี้
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('logDate').value = today;
    
    loadHealthLogs();
    
    // Form submission
    document.getElementById('healthForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        saveHealth(formData);
    });
    
    document.getElementById('editForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        updateHealthLog(formData);
    });
    
    // Modal close buttons
    document.querySelectorAll('.close').forEach(button => {
        button.addEventListener('click', () => {
            document.querySelectorAll('.modal').forEach(modal => {
                modal.style.display = 'none';
            });
        });
    });
    
    // Close modal when clicking outside
    window.addEventListener('click', (e) => {
        document.querySelectorAll('.modal').forEach(modal => {
            if (e.target === modal) {
                modal.style.display = 'none';
            }
        });
    });
});
