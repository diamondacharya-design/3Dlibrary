pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
let library = JSON.parse(localStorage.getItem('tunawLibrary')) || [];
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x000510, 50, 250);
scene.background = new THREE.Color(0x000005);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(0, 40, 80);
camera.lookAt(0, 0, 0);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('canvas-container').appendChild(renderer.domElement);

const buildings = [];
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();
let selectedBuilding = null;

const groundGeometry = new THREE.PlaneGeometry(300, 300);
const groundMaterial = new THREE.MeshStandardMaterial({ 
    color: 0x001020,
    emissive: 0x002040,
    emissiveIntensity: 0.2,
    roughness: 0.3,
    metalness: 0.8,
    transparent: true,
    opacity: 0.8
});
const ground = new THREE.Mesh(groundGeometry, groundMaterial);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

const gridHelper = new THREE.GridHelper(300, 30, 0x00ffff, 0x004466);
gridHelper.material.transparent = true;
gridHelper.material.opacity = 0.4;
scene.add(gridHelper);

const ambientLight = new THREE.AmbientLight(0x002040, 0.4);
scene.add(ambientLight);

const directionalLight = new THREE.DirectionalLight(0x00ffff, 0.8);
directionalLight.position.set(50, 100, 50);
directionalLight.castShadow = true;
directionalLight.shadow.camera.left = -150;
directionalLight.shadow.camera.right = 150;
directionalLight.shadow.camera.top = 150;
directionalLight.shadow.camera.bottom = -150;
scene.add(directionalLight);

const accentLight1 = new THREE.PointLight(0x00ffff, 1.5, 100);
accentLight1.position.set(-40, 30, -40);
scene.add(accentLight1);

const accentLight2 = new THREE.PointLight(0x00aaff, 1.5, 100);
accentLight2.position.set(40, 30, 40);
scene.add(accentLight2);

const accentLight3 = new THREE.PointLight(0x0099ff, 1, 80);
accentLight3.position.set(0, 50, 0);
scene.add(accentLight3);

const particlesGeometry = new THREE.BufferGeometry();
const particlesCount = 1500;
const posArray = new Float32Array(particlesCount * 3);

for (let i = 0; i < particlesCount * 3; i++) {
    posArray[i] = (Math.random() - 0.5) * 300;
}

particlesGeometry.setAttribute('position', new THREE.BufferAttribute(posArray, 3));
const particlesMaterial = new THREE.PointsMaterial({
    size: 0.5,
    color: 0x00ffff,
    transparent: true,
    opacity: 0.6,
    blending: THREE.AdditiveBlending
});

const particlesMesh = new THREE.Points(particlesGeometry, particlesMaterial);
scene.add(particlesMesh);

const colorPalette = [
    0x00ffff, 0x0099ff, 0x00ffaa, 0x66ffcc, 0x00ccff,
    0x33ffff, 0x0077ff, 0x00ddff, 0x55eeff, 0x00bbff
];

function createBuilding(book, index, totalBooks) {
    const cols = Math.ceil(Math.sqrt(totalBooks));
    const row = Math.floor(index / cols);
    const col = index % cols;

    const height = Math.min(Math.max(book.pages / 15, 10), 40);
    
    const buildingGeometry = new THREE.BoxGeometry(8, height, 8);
    const buildingMaterial = new THREE.MeshStandardMaterial({ 
        color: book.color,
        emissive: book.color,
        emissiveIntensity: 0.5,
        metalness: 0.3,
        roughness: 0.1,
        transparent: true,
        opacity: 0.7,
        side: THREE.DoubleSide
    });
    
    const building = new THREE.Mesh(buildingGeometry, buildingMaterial);

    const spacing = 20;
    const offsetX = (cols - 1) * spacing / 2;
    const offsetZ = (Math.ceil(totalBooks / cols) - 1) * spacing / 2;
    
    building.position.set(
        col * spacing - offsetX,
        height / 2,
        row * spacing - offsetZ
    );
    
    building.castShadow = true;
    building.receiveShadow = true;
    building.userData = book;
    
    const edgesGeometry = new THREE.EdgesGeometry(buildingGeometry);
    const edgesMaterial = new THREE.LineBasicMaterial({ 
        color: book.color,
        transparent: true,
        opacity: 0.8,
        linewidth: 2
    });
    const edges = new THREE.LineSegments(edgesGeometry, edgesMaterial);
    building.add(edges)

    for (let i = 0; i < 4; i++) {
        for (let j = 0; j < Math.floor(height / 3); j++) {
            const windowGeometry = new THREE.BoxGeometry(0.5, 0.8, 0.1);
            const windowMaterial = new THREE.MeshStandardMaterial({ 
                color: 0x00ffff,
                emissive: 0x00ffff,
                emissiveIntensity: 0.8,
                transparent: true,
                opacity: 0.6
            });
            const window1 = new THREE.Mesh(windowGeometry, windowMaterial);
            window1.position.set(i * 2 - 3, j * 3 - height/2 + 2, 4.1);
            building.add(window1);
        }
    }
    
    scene.add(building);
    buildings.push(building);
}

function rebuildCity() {
    buildings.forEach(building => {
        scene.remove(building);
    });
    buildings.length = 0;

    library.forEach((book, index) => {
        createBuilding(book, index, library.length);
    });
}

document.getElementById('admin-toggle').addEventListener('click', () => {
    document.getElementById('admin-panel').classList.toggle('active');
});

document.getElementById('pdf-file').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        document.getElementById('file-name').textContent = file.name;
    }
});

async function addBook() {
    const title = document.getElementById('book-title').value.trim();
    const author = document.getElementById('book-author').value.trim();
    const genre = document.getElementById('book-genre').value.trim();
    const fileInput = document.getElementById('pdf-file');
    const file = fileInput.files[0];

    if (!title || !author || !genre || !file) {
        alert('Please fill all fields and select a PDF file');
        return;
    }

    const reader = new FileReader();
    reader.onload = async function(e) {
        const typedArray = new Uint8Array(e.target.result);
        const pdf = await pdfjsLib.getDocument(typedArray).promise;
        const pageCount = pdf.numPages;

        const base64 = btoa(
            new Uint8Array(e.target.result)
                .reduce((data, byte) => data + String.fromCharCode(byte), '')
        );

        const book = {
            id: Date.now(),
            title,
            author,
            genre,
            pages: pageCount,
            color: colorPalette[library.length % colorPalette.length],
            pdfData: base64
        };

        library.push(book);
        localStorage.setItem('tunawLibrary', JSON.stringify(library));
        
        rebuildCity();
        updateBookList();

        document.getElementById('book-title').value = '';
        document.getElementById('book-author').value = '';
        document.getElementById('book-genre').value = '';
        document.getElementById('pdf-file').value = '';
        document.getElementById('file-name').textContent = '';
        
        alert(`Book "${title}" added successfully with ${pageCount} pages!`);
    };

    reader.readAsArrayBuffer(file);
}

function deleteBook(id) {
    if (confirm('Are you sure you want to delete this book?')) {
        library = library.filter(book => book.id !== id);
        localStorage.setItem('tunawLibrary', JSON.stringify(library));
        rebuildCity();
        updateBookList();
    }
}

function clearLibrary() {
    if (confirm('Are you sure you want to clear the entire library?')) {
        library = [];
        localStorage.setItem('tunawLibrary', JSON.stringify(library));
        rebuildCity();
        updateBookList();
    }
}

function updateBookList() {
    const listContainer = document.getElementById('book-list-items');
    if (library.length === 0) {
        listContainer.innerHTML = '<p style="color: #88ddff; font-size: 12px; padding: 16px; background: rgba(0, 50, 80, 0.2); border-radius: 8px; text-align: center; font-weight: 500;">No books yet. Add your first book!</p>';
        return;
    }

    listContainer.innerHTML = library.map(book => `
        <div class="book-item">
            <div class="book-item-title">${book.title}</div>
            <div class="book-item-info">Author: ${book.author}</div>
            <div class="book-item-info">Genre: ${book.genre}</div>
            <div class="book-item-info">Pages: ${book.pages}</div>
            <button class="btn btn-delete" onclick="deleteBook(${book.id})">Delete</button>
        </div>
    `).join('');
}
let currentPdf = null;
let currentPage = 1;
let totalPages = 0;

async function openPdfViewer(book) {
    const pdfViewer = document.getElementById('pdf-viewer');
    const pdfTitle = document.getElementById('pdf-viewer-title');
    
    pdfTitle.textContent = book.title;
    pdfViewer.classList.add('active');
    
    const binaryString = atob(book.pdfData);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
    }
    
    currentPdf = await pdfjsLib.getDocument(bytes).promise;
    totalPages = currentPdf.numPages;
    currentPage = 1;
    
    renderPage(currentPage);
}

async function renderPage(pageNum) {
    const page = await currentPdf.getPage(pageNum);
    const canvas = document.getElementById('pdf-canvas');
    const context = canvas.getContext('2d');
    
    const viewport = page.getViewport({ scale: 1.5 });
    canvas.height = viewport.height;
    canvas.width = viewport.width;
    
    const renderContext = {
        canvasContext: context,
        viewport: viewport
    };
    
    await page.render(renderContext).promise;
    
    document.getElementById('pdf-page-info').textContent = `Page ${pageNum} of ${totalPages}`;
    document.getElementById('pdf-prev').disabled = pageNum <= 1;
    document.getElementById('pdf-next').disabled = pageNum >= totalPages;
}

document.getElementById('pdf-close').addEventListener('click', () => {
    document.getElementById('pdf-viewer').classList.remove('active');
    currentPdf = null;
});

document.getElementById('pdf-prev').addEventListener('click', () => {
    if (currentPage > 1) {
        currentPage--;
        renderPage(currentPage);
    }
});

document.getElementById('pdf-next').addEventListener('click', () => {
    if (currentPage < totalPages) {
        currentPage++;
        renderPage(currentPage);
    }
});

let isDragging = false;
let previousMousePosition = { x: 0, y: 0 };

renderer.domElement.addEventListener('mousedown', (e) => {
    isDragging = true;
    previousMousePosition = { x: e.clientX, y: e.clientY };
});

renderer.domElement.addEventListener('mousemove', (e) => {
    mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;

    if (isDragging) {
        const deltaX = e.clientX - previousMousePosition.x;
        camera.position.x -= deltaX * 0.1;
        previousMousePosition = { x: e.clientX, y: e.clientY };
    }
});

renderer.domElement.addEventListener('mouseup', () => {
    isDragging = false;
});

renderer.domElement.addEventListener('click', (e) => {
    raycaster.setFromCamera(mouse, camera);
    const intersects = raycaster.intersectObjects(buildings);

    if (intersects.length > 0) {
        const clickedBuilding = intersects[0].object;
        
        if (selectedBuilding) {
            selectedBuilding.material.emissiveIntensity = 0.5;
            selectedBuilding.material.opacity = 0.7;
        }
        
        selectedBuilding = clickedBuilding;
        selectedBuilding.material.emissiveIntensity = 1.2;
        selectedBuilding.material.opacity = 0.9;
        
        const book = clickedBuilding.userData;
        document.getElementById('book-details').innerHTML = `
            <div class="book-title">${book.title}</div>
            <div class="book-info">📚 Author: ${book.author}</div>
            <div class="book-info">🏷️ Genre: ${book.genre}</div>
            <div class="book-info">📄 Pages: ${book.pages}</div>
            <div class="book-info">🏢 Building Height: ${Math.round(clickedBuilding.geometry.parameters.height)}m</div>
        `;
        openPdfViewer(book);
    }
});

renderer.domElement.addEventListener('wheel', (e) => {
    e.preventDefault();
    camera.position.z += e.deltaY * 0.05;
    camera.position.z = Math.max(30, Math.min(200, camera.position.z));
});

document.getElementById('search-input').addEventListener('input', (e) => {
    const searchTerm = e.target.value.toLowerCase();
    
    buildings.forEach(building => {
        const book = building.userData;
        const matches = book.title.toLowerCase().includes(searchTerm) ||
                      book.author.toLowerCase().includes(searchTerm) ||
                      book.genre.toLowerCase().includes(searchTerm);
        
        if (searchTerm === '') {
            building.material.emissiveIntensity = 0.5;
            building.material.opacity = 0.7;
        } else if (matches) {
            building.material.emissiveIntensity = 1.2;
            building.material.opacity = 0.95;
        } else {
            building.material.emissiveIntensity = 0.2;
            building.material.opacity = 0.3;
        }
    });
});

function animate() {
    requestAnimationFrame(animate);

    particlesMesh.rotation.y += 0.0003;
    particlesMesh.rotation.x += 0.0001;

    if (selectedBuilding) {
        const pulse = Math.sin(Date.now() * 0.004) * 0.3 + 1.0;
        selectedBuilding.material.emissiveIntensity = pulse;
    }

    raycaster.setFromCamera(mouse, camera);
    const intersects = raycaster.intersectObjects(buildings);
    
    buildings.forEach(building => {
        if (building !== selectedBuilding) {
            building.material.emissiveIntensity = 0.5;
            building.material.opacity = 0.7;
        }
    });

    if (intersects.length > 0 && intersects[0].object !== selectedBuilding) {
        intersects[0].object.material.emissiveIntensity = 0.8;
        intersects[0].object.material.opacity = 0.85;
    }

    const time = Date.now() * 0.001;
    accentLight1.intensity = 1.5 + Math.sin(time * 0.7) * 0.3;
    accentLight2.intensity = 1.5 + Math.cos(time * 0.5) * 0.3;
    accentLight3.intensity = 1 + Math.sin(time * 0.9) * 0.2;

    renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

updateBookList();
rebuildCity();
animate();