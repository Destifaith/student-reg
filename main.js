
        document.addEventListener('DOMContentLoaded', function() {
            // DOM Elements
            const cameraBtn = document.getElementById('cameraBtn');
            const galleryBtn = document.getElementById('galleryBtn');
            const galleryInput = document.getElementById('galleryInput');
            const cameraPreview = document.getElementById('cameraPreview');
            const cameraControls = document.getElementById('cameraControls');
            const captureBtn = document.getElementById('captureBtn');
            const retakeBtn = document.getElementById('retakeBtn');
            const closeCameraBtn = document.getElementById('closeCameraBtn');
            const addStudentBtn = document.getElementById('addStudentBtn');
            const exportBtn = document.getElementById('exportBtn');
            const clearBtn = document.getElementById('clearBtn');
            const form = document.getElementById('studentForm');
            const entriesCount = document.getElementById('entriesCount');
            const entriesBadge = document.getElementById('entriesBadge');
            const entriesTable = document.getElementById('entriesTable');
            const entriesTableBody = document.getElementById('entriesTableBody');
            const emptyState = document.getElementById('emptyState');
            const countdown = document.getElementById('countdown');
            const currentTime = document.getElementById('currentTime');
            const imagePreview = document.getElementById('imagePreview');
            
            // Application State
            let studentPhoto = null;
            let students = [];
            let lastExportTime = localStorage.getItem('lastExportTime');
            let exportCooldown = 24 * 60 * 60 * 1000; // 24 hours in milliseconds
            let stream = null;
            let canvas = document.createElement('canvas');
            let context = canvas.getContext('2d');
            
            // Initialize the application
            function init() {
                loadStudents();
                updateUI();
                startCountdown();
                updateCurrentTime();
                
                // Set up event listeners
                setupEventListeners();
            }
            
            // Update current time display
            function updateCurrentTime() {
                const now = new Date();
                const timeString = now.toLocaleTimeString();
                const dateString = now.toLocaleDateString();
                currentTime.textContent = `${dateString} ${timeString}`;
                
                // Update every second
                setTimeout(updateCurrentTime, 1000);
            }
            
            // Set up all event listeners
            function setupEventListeners() {
                // Camera handling
                cameraBtn.addEventListener('click', function() {
                    startCamera();
                });
                
                captureBtn.addEventListener('click', function() {
                    capturePhoto();
                });
                
                retakeBtn.addEventListener('click', function() {
                    studentPhoto = null;
                    updateImagePreview();
                    cameraControls.style.display = 'flex';
                });
                
                closeCameraBtn.addEventListener('click', function() {
                    stopCamera();
                });
                
                // Gallery handling
                galleryBtn.addEventListener('click', function() {
                    galleryInput.click();
                });
                
                galleryInput.addEventListener('change', function() {
                    if (this.files.length > 0) {
                        handleFile(this.files[0]);
                    }
                });
                
                // Form submission
                addStudentBtn.addEventListener('click', function() {
                    addStudent();
                });
                
                // Export and clear buttons
                exportBtn.addEventListener('click', function() {
                    exportToExcel();
                });
                
                clearBtn.addEventListener('click', function() {
                    if (confirm('Are you sure you want to clear all student records? This cannot be undone.')) {
                        clearStudents();
                    }
                });
            }
            
            // Start camera
            async function startCamera() {
                try {
                    stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
                    cameraPreview.srcObject = stream;
                    cameraPreview.style.display = 'block';
                    cameraControls.style.display = 'flex';
                } catch (err) {
                    alert('Error accessing camera: ' + err.message);
                }
            }
            
            // Stop camera
            function stopCamera() {
                if (stream) {
                    stream.getTracks().forEach(track => track.stop());
                    stream = null;
                }
                cameraPreview.style.display = 'none';
                cameraControls.style.display = 'none';
            }
            
            // Capture photo from camera
            function capturePhoto() {
                canvas.width = cameraPreview.videoWidth;
                canvas.height = cameraPreview.videoHeight;
                context.drawImage(cameraPreview, 0, 0, canvas.width, canvas.height);
                
                studentPhoto = {
                    name: `student_photo_${Date.now()}.png`,
                    data: canvas.toDataURL('image/png')
                };
                
                updateImagePreview();
                stopCamera();
            }
            
            // Handle file from gallery
            function handleFile(file) {
                if (!file.type.match('image.*')) {
                    alert('Please upload only image files.');
                    return;
                }
                
                const reader = new FileReader();
                
                reader.onload = function(e) {
                    studentPhoto = {
                        name: file.name,
                        data: e.target.result
                    };
                    
                    updateImagePreview();
                };
                
                reader.readAsDataURL(file);
            }
            
            // Update image preview area
            function updateImagePreview() {
                imagePreview.innerHTML = '';
                
                if (studentPhoto) {
                    const previewItem = document.createElement('div');
                    previewItem.className = 'preview-item';
                    
                    const img = document.createElement('img');
                    img.src = studentPhoto.data;
                    img.alt = studentPhoto.name;
                    
                    const removeBtn = document.createElement('button');
                    removeBtn.className = 'remove-btn';
                    removeBtn.innerHTML = '×';
                    removeBtn.addEventListener('click', function(e) {
                        e.stopPropagation();
                        studentPhoto = null;
                        updateImagePreview();
                    });
                    
                    previewItem.appendChild(img);
                    previewItem.appendChild(removeBtn);
                    imagePreview.appendChild(previewItem);
                }
            }
            
            // Add a new student
            function addStudent() {
                // Get form data
                const formData = new FormData(form);
                const data = {};
                
                for (let [key, value] of formData.entries()) {
                    data[key] = value;
                }
                
                // Validate required fields
                if (!data.firstName || !data.lastName || !data.dateOfBirth || !data.gender || 
                    !data.parentFirstName || !data.parentLastName || !data.parentPhone || 
                    !data.course || !data.class) {
                    alert('Please fill in all required fields (marked with *).');
                    return;
                }
                
                // Create student object
                const student = {
                    id: Date.now().toString(),
                    firstName: data.firstName,
                    middleName: data.middleName || '',
                    lastName: data.lastName,
                    dateOfBirth: data.dateOfBirth,
                    gender: data.gender,
                    nationality: data.nationality || '',
                    address: data.address || '',
                    parentFirstName: data.parentFirstName,
                    parentLastName: data.parentLastName,
                    parentEmail: data.parentEmail || '',
                    parentPhone: data.parentPhone,
                    parentAddress: data.parentAddress || '',
                    course: data.course,
                    class: data.class,
                    admissionDate: data.admissionDate || '',
                    studentId: data.studentId || '',
                    photo: studentPhoto,
                    timestamp: new Date().toISOString(),
                    displayDate: new Date().toLocaleString()
                };
                
                // Add to students array
                students.push(student);
                
                // Save to localStorage
                saveStudents();
                
                // Reset form and photo
                form.reset();
                studentPhoto = null;
                updateImagePreview();
                
                // Update UI
                updateUI();
                
                // Show success message
                alert('Student record added successfully!');
            }
            
            // Load students from localStorage
            function loadStudents() {
                const storedStudents = localStorage.getItem('studentRecords');
                if (storedStudents) {
                    students = JSON.parse(storedStudents);
                }
            }
            
            // Save students to localStorage
            function saveStudents() {
                localStorage.setItem('studentRecords', JSON.stringify(students));
            }
            
            // Update the UI based on current state
            function updateUI() {
                // Update counts
                entriesCount.textContent = students.length;
                entriesBadge.textContent = students.length;
                
                // Show/hide empty state and table
                if (students.length === 0) {
                    emptyState.style.display = 'block';
                    entriesTable.style.display = 'none';
                } else {
                    emptyState.style.display = 'none';
                    entriesTable.style.display = 'table';
                    
                    // Populate table
                    entriesTableBody.innerHTML = '';
                    students.forEach(student => {
                        const row = document.createElement('tr');
                        
                        // Format date of birth for display
                        const dob = new Date(student.dateOfBirth);
                        const formattedDob = dob.toLocaleDateString();
                        
                        // Create tooltip content
                        const tooltipContent = `
                            <strong>Full Name:</strong> ${student.firstName} ${student.middleName} ${student.lastName}<br>
                            <strong>Date of Birth:</strong> ${formattedDob}<br>
                            <strong>Gender:</strong> ${student.gender}<br>
                            <strong>Nationality:</strong> ${student.nationality || 'Not specified'}<br>
                            <strong>Address:</strong> ${student.address || 'Not specified'}<br>
                            <strong>Parent:</strong> ${student.parentFirstName} ${student.parentLastName}<br>
                            <strong>Parent Phone:</strong> ${student.parentPhone}<br>
                            <strong>Course:</strong> ${student.course}<br>
                            <strong>Class:</strong> ${student.class}<br>
                            <strong>Student ID:</strong> ${student.studentId || 'Not assigned'}
                        `;
                        
                        row.innerHTML = `
                            <td>
                                ${student.photo ? 
                                    `<img src="${student.photo.data}" alt="Student Photo" class="student-photo">` : 
                                    '<div style="width:50px;height:50px;border-radius:50%;background:#ddd;display:flex;align-items:center;justify-content:center;">No Photo</div>'
                                }
                            </td>
                            <td>${student.firstName} ${student.lastName}</td>
                            <td>${formattedDob}</td>
                            <td>${student.parentFirstName} ${student.parentLastName}</td>
                            <td>${student.course}</td>
                            <td>${student.class}</td>
                            <td>
                                <span class="tooltip">📋
                                    <span class="tooltiptext">${tooltipContent}</span>
                                </span>
                            </td>
                            <td>
                                <button class="btn" onclick="viewStudent('${student.id}')">View</button>
                                <button class="btn btn-danger" onclick="deleteStudent('${student.id}')">Delete</button>
                            </td>
                        `;
                        
                        entriesTableBody.appendChild(row);
                    });
                }
                
                // Update export button state
                updateExportButtonState();
            }
            
            // Update export button based on cooldown
            function updateExportButtonState() {
                const now = Date.now();
                const lastExport = lastExportTime ? parseInt(lastExportTime) : 0;
                const timeRemaining = lastExport + exportCooldown - now;
                
                if (timeRemaining > 0 || students.length === 0) {
                    exportBtn.disabled = true;
                    if (students.length === 0) {
                        exportBtn.textContent = 'No records to export';
                    } else {
                        exportBtn.textContent = 'Export Available in ' + formatTime(timeRemaining);
                    }
                } else {
                    exportBtn.disabled = false;
                    exportBtn.textContent = 'Export All to Excel';
                }
            }
            
            // Start the countdown timer
            function startCountdown() {
                setInterval(function() {
                    const now = Date.now();
                    const lastExport = lastExportTime ? parseInt(lastExportTime) : 0;
                    const timeRemaining = lastExport + exportCooldown - now;
                    
                    if (timeRemaining > 0) {
                        countdown.textContent = formatTime(timeRemaining);
                    } else {
                        countdown.textContent = '00:00:00';
                    }
                    
                    updateExportButtonState();
                }, 1000);
            }
            
            // Format time in HH:MM:SS
            function formatTime(milliseconds) {
                const totalSeconds = Math.floor(milliseconds / 1000);
                const hours = Math.floor(totalSeconds / 3600);
                const minutes = Math.floor((totalSeconds % 3600) / 60);
                const seconds = totalSeconds % 60;
                
                return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
            }
            
            // Export all students to Excel
            function exportToExcel() {
                if (students.length === 0) {
                    alert('No student records to export.');
                    return;
                }
                
                // Check if cooldown has passed
                const now = Date.now();
                const lastExport = lastExportTime ? parseInt(lastExportTime) : 0;
                
                if (lastExport + exportCooldown > now) {
                    alert('Export is still on cooldown. Please wait until the timer expires.');
                    return;
                }
                
                // Create Excel workbook
                const wb = XLSX.utils.book_new();
                
                // Create main data worksheet
                const worksheetData = [
                    ['First Name', 'Middle Name', 'Last Name', 'Date of Birth', 'Gender', 'Nationality', 
                     'Address', 'Parent First Name', 'Parent Last Name', 'Parent Email', 'Parent Phone', 
                     'Parent Address', 'Course', 'Class', 'Admission Date', 'Student ID', 'Date Added']
                ];
                
                students.forEach(student => {
                    worksheetData.push([
                        student.firstName,
                        student.middleName,
                        student.lastName,
                        student.dateOfBirth,
                        student.gender,
                        student.nationality,
                        student.address,
                        student.parentFirstName,
                        student.parentLastName,
                        student.parentEmail,
                        student.parentPhone,
                        student.parentAddress,
                        student.course,
                        student.class,
                        student.admissionDate,
                        student.studentId,
                        student.displayDate
                    ]);
                });
                
                const ws = XLSX.utils.aoa_to_sheet(worksheetData);
                XLSX.utils.book_append_sheet(wb, ws, 'Student Records');
                
                // Create photos worksheet if there are photos
                let hasPhotos = false;
                students.forEach(student => {
                    if (student.photo) {
                        hasPhotos = true;
                    }
                });
                
                if (hasPhotos) {
                    const photoData = [['Student ID', 'Student Name', 'Photo Name', 'Photo Data (Base64)']];
                    
                    students.forEach(student => {
                        if (student.photo) {
                            photoData.push([
                                student.id,
                                `${student.firstName} ${student.lastName}`,
                                student.photo.name,
                                student.photo.data
                            ]);
                        }
                    });
                    
                    const wsPhotos = XLSX.utils.aoa_to_sheet(photoData);
                    XLSX.utils.book_append_sheet(wb, wsPhotos, 'Student Photos');
                }
                
                // Generate Excel file and download
                const fileName = `student_records_${new Date().toISOString().split('T')[0]}.xlsx`;
                XLSX.writeFile(wb, fileName);
                
                // Update last export time
                lastExportTime = now.toString();
                localStorage.setItem('lastExportTime', lastExportTime);
                
                // Show success message
                alert(`Successfully exported ${students.length} student records to Excel!`);
                
                // Update UI
                updateExportButtonState();
            }
            
            // Clear all students
            function clearStudents() {
                students = [];
                saveStudents();
                updateUI();
            }
            
            // View a specific student (for the action buttons)
            window.viewStudent = function(id) {
                const student = students.find(s => s.id === id);
                if (student) {
                    // Format date of birth for display
                    const dob = new Date(student.dateOfBirth);
                    const formattedDob = dob.toLocaleDateString();
                    
                    let admissionDate = 'Not specified';
                    if (student.admissionDate) {
                        const admDate = new Date(student.admissionDate);
                        admissionDate = admDate.toLocaleDateString();
                    }
                    
                    alert(
                        `Student Details:\n\n` +
                        `Name: ${student.firstName} ${student.middleName} ${student.lastName}\n` +
                        `Date of Birth: ${formattedDob}\n` +
                        `Gender: ${student.gender}\n` +
                        `Nationality: ${student.nationality || 'Not specified'}\n` +
                        `Address: ${student.address || 'Not specified'}\n\n` +
                        `Parent Information:\n` +
                        `Parent Name: ${student.parentFirstName} ${student.parentLastName}\n` +
                        `Parent Email: ${student.parentEmail || 'Not specified'}\n` +
                        `Parent Phone: ${student.parentPhone}\n` +
                        `Parent Address: ${student.parentAddress || 'Same as student'}\n\n` +
                        `Academic Information:\n` +
                        `Course: ${student.course}\n` +
                        `Class: ${student.class}\n` +
                        `Admission Date: ${admissionDate}\n` +
                        `Student ID: ${student.studentId || 'Not assigned'}`
                    );
                }
            };
            
            // Delete a specific student (for the action buttons)
            window.deleteStudent = function(id) {
                if (confirm('Are you sure you want to delete this student record?')) {
                    students = students.filter(s => s.id !== id);
                    saveStudents();
                    updateUI();
                }
            };
            
            // Initialize the application
            init();
        });
    