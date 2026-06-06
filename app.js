/* ═══════════════════════════════════════════════════════════════
   Home Mall Admin Panel — App Logic
   Handles: Dynamic data, animations, greeting, clock, 
   store toggle, nav interactions, activity feed
   ═══════════════════════════════════════════════════════════════ */

(function () {
  'use strict';

  // ─── DOM References ───
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  const statusTime = $('#statusTime');
  const greetingText = $('#greetingText');
  const revenueValue = $('#revenueValue');
  const ordersValue = $('#ordersValue');
  const deliveryValue = $('#deliveryValue');
  const storeToggle = $('#storeToggle');
  const storeStatus = $('#storeStatus');
  const activityFeed = $('#activityFeed');
  const sidebarItems = $$('.sidebar-item');
  const pageTitle = $('#pageTitle');

  // ─── Time & Greeting ───
  function updateClock() {
    const now = new Date();
    const h = now.getHours();
    const m = now.getMinutes().toString().padStart(2, '0');
    statusTime.textContent = `${h}:${m}`;

    if (h < 12) greetingText.textContent = 'Good Morning';
    else if (h < 17) greetingText.textContent = 'Good Afternoon';
    else greetingText.textContent = 'Good Evening';
  }

  updateClock();
  setInterval(updateClock, 30000);

  // ─── Animated Counter ───
  function animateValue(el, start, end, duration, prefix = '', suffix = '') {
    const startTime = performance.now();
    const diff = end - start;

    function step(currentTime) {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(start + diff * eased);

      if (prefix === '₹') {
        el.textContent = `₹${current.toLocaleString('en-IN')}`;
      } else {
        el.textContent = `${prefix}${current}${suffix}`;
      }

      if (progress < 1) {
        requestAnimationFrame(step);
      }
    }

    requestAnimationFrame(step);
  }

  // ─── Initialize Dashboard Data (Live from Firestore) ───
  function loadDashboardData() {
    // Live Orders count from Firestore
    if (window.fireDB) {
      window.fireDB.collection('orders')
        .where('status', 'in', ['Pending', 'Accepted', 'PickedUp', 'Delivering'])
        .onSnapshot((snapshot) => {
          const count = snapshot.size;
          animateValue(ordersValue, parseInt(ordersValue.textContent) || 0, count, 800);
        });

      // Revenue from delivered orders
      window.fireDB.collection('orders')
        .where('status', '==', 'Delivered')
        .onSnapshot((snapshot) => {
          let totalRevenue = 0;
          snapshot.forEach(doc => {
            totalRevenue += doc.data().total || 0;
          });
          animateValue(revenueValue, 0, totalRevenue, 1200, '₹');
        });

      // Product count for delivery partners (placeholder)
      setTimeout(() => {
        animateValue(deliveryValue, 0, 8, 600);
      }, 700);
    } else {
      // Fallback if Firebase not loaded
      setTimeout(() => { animateValue(revenueValue, 0, 0, 1200, '₹'); }, 300);
      setTimeout(() => { animateValue(ordersValue, 0, 0, 800); }, 500);
      setTimeout(() => { animateValue(deliveryValue, 0, 0, 600); }, 700);
    }
  }

  loadDashboardData();

  // ─── Store Toggle ───
  storeToggle.addEventListener('change', function () {
    const statusEl = storeStatus;
    const dotEl = statusEl.querySelector('.store-status-dot');
    const textEl = statusEl.querySelector('span');

    if (this.checked) {
      statusEl.classList.remove('offline');
      textEl.innerHTML = 'Store is <strong>Live</strong>';
      dotEl.classList.add('pulse');
    } else {
      statusEl.classList.add('offline');
      textEl.innerHTML = 'Store is <strong>Offline</strong>';
      dotEl.classList.remove('pulse');
    }

    // Haptic feedback if available
    if (navigator.vibrate) navigator.vibrate(30);
  });

  // ─── Sidebar Navigation ───
  function switchTab(targetTabId, pushState = true) {
    if (!targetTabId) return;

    // 1. Update Sidebar Active State
    sidebarItems.forEach((n) => {
      const isActive = n.dataset.tab === targetTabId;
      n.classList.toggle('active', isActive);
    });

    // 2. Update Page Title
    const titles = {
      'dashboard': 'Dashboard Overview',
      'ordersTab': 'Manage Orders',
      'allProducts': 'Product Inventory',
      'addProduct': 'Add New Product',
      'manageDelivery': 'Delivery Fleet'
    };
    if (pageTitle && titles[targetTabId]) {
      pageTitle.textContent = titles[targetTabId];
    }

    // 3. Update Panes
    $$('.tab-pane').forEach((pane) => {
      const isActive = pane.id === targetTabId;
      pane.classList.toggle('active', isActive);
    });

    // 4. Update History State
    if (pushState && (!history.state || history.state.tabId !== targetTabId)) {
      history.pushState({ tabId: targetTabId }, '', `#${targetTabId}`);
    }

    // 5. Special handling
    if (targetTabId === 'dashboard') {
      loadDashboardData();
    }
  }

  // ─── Firebase Storage Helper (Improved) ───
  function uploadFileToStorage(file, path) {
    return new Promise((resolve, reject) => {
      if (!window.fireStorage) {
        return reject(new Error('Storage not initialized'));
      }

      try {
        const storageRef = window.fireStorage.ref();
        const fileRef = storageRef.child(path);

        console.log(`Starting upload to: ${path}`);
        const uploadTask = fileRef.put(file);

        // Listen for state changes, errors, and completion of the upload.
        uploadTask.on('state_changed',
          (snapshot) => {
            const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
            console.log('Upload is ' + progress + '% done');
          },
          (error) => {
            console.error('Upload task error:', error);
            // Specifically identify CORS issues
            if (error.code === 'storage/retry-limit-exceeded') {
              reject(new Error('Upload timed out. This usually means a CORS policy is blocking the request from localhost.'));
            } else {
              reject(error);
            }
          },
          () => {
            // Upload completed successfully, now we can get the download URL
            uploadTask.snapshot.ref.getDownloadURL().then((downloadURL) => {
              console.log('File available at', downloadURL);
              resolve(downloadURL);
            }).catch(reject);
          }
        );
      } catch (err) {
        console.error('Upload sync error:', err);
        reject(err);
      }
    });
  }

  // Initialize history state on load
  const handleInitialNavigation = () => {
    const hash = window.location.hash.substring(1);
    const tabExists = hash && document.getElementById(hash) && document.getElementById(hash).classList.contains('tab-pane');
    const initialTab = tabExists ? hash : ($('.tab-pane.active')?.id || 'dashboard');

    switchTab(initialTab, false);
    history.replaceState({ tabId: initialTab }, '', `#${initialTab}`);
  };

  handleInitialNavigation();

  // Listen for back/forward buttons
  window.addEventListener('popstate', (event) => {
    if (event.state && event.state.tabId) {
      switchTab(event.state.tabId, false);
    } else {
      // Fallback for cases where state might be missing
      const hash = window.location.hash.substring(1);
      if (hash) switchTab(hash, false);
    }
  });

  sidebarItems.forEach((item) => {
    item.addEventListener('click', function (e) {
      const targetTabId = this.dataset.tab;
      if (!targetTabId) return;

      const currentActive = $('.tab-pane.active')?.id;
      if (targetTabId === currentActive) return;

      switchTab(targetTabId);
    });
  });

  // ─── Mobile Back Button Handler ───
  // Handle hardware back button for Android/Capacitor
  document.addEventListener('backbutton', (e) => {
    e.preventDefault();
    if (window.history.length > 1) {
      window.history.back();
    }
  }, false);

  // ─── Activity Feed (Dynamic from Firestore) ───
  const activityFeedState = {
    orders: [],
    products: [],
    lowStock: []
  };

  function timeAgo(date) {
    if (!date) return 'Just now';
    const seconds = Math.floor((new Date() - date) / 1000);
    let interval = seconds / 31536000;
    if (interval > 1) return Math.floor(interval) + " yr ago";
    interval = seconds / 2592000;
    if (interval > 1) return Math.floor(interval) + " mo ago";
    interval = seconds / 86400;
    if (interval > 1) return Math.floor(interval) + " d ago";
    interval = seconds / 3600;
    if (interval > 1) return Math.floor(interval) + " hr ago";
    interval = seconds / 60;
    if (interval > 1) return Math.floor(interval) + " min ago";
    return Math.floor(seconds) + " sec ago";
  }

  function renderActivityFeed() {
    if (!activityFeed) return;
    activityFeed.innerHTML = '';

    // Combine all activities
    let combined = [
      ...activityFeedState.orders,
      ...activityFeedState.products,
      ...activityFeedState.lowStock
    ];

    // Sort by timestamp descending
    combined.sort((a, b) => b.timestamp - a.timestamp);

    // Take top 5
    const latest = combined.slice(0, 5);

    if (latest.length === 0) {
      activityFeed.innerHTML = '<p style="text-align: center; color: var(--gray-400); font-size: 13px; margin-top: 20px;">No recent activity</p>';
      return;
    }

    latest.forEach((item, i) => {
      const el = document.createElement('div');
      el.className = 'activity-item';
      el.style.animationDelay = `${440 + i * 60}ms`;
      el.innerHTML = `
        <div class="activity-item__icon activity-item__icon--${item.iconClass}">
          ${item.icon}
        </div>
        <div class="activity-item__body">
          <p class="activity-item__title">${item.title}</p>
          <p class="activity-item__time">${item.time}</p>
        </div>
        <span class="activity-item__badge activity-item__badge--${item.badgeClass}">${item.badge}</span>
      `;
      activityFeed.appendChild(el);
    });
  }

  // Set up live listeners for Activity Feed
  if (window.fireDB) {
    // 1. Recent Orders
    window.fireDB.collection('orders')
      .orderBy('createdAt', 'desc')
      .limit(5)
      .onSnapshot((snapshot) => {
        activityFeedState.orders = snapshot.docs.map(doc => {
          const data = doc.data();
          const ts = data.createdAt ? data.createdAt.toMillis() : Date.now();
          return {
            icon: '📦',
            iconClass: 'order',
            title: `New order #${doc.id.slice(-4)} received`,
            time: timeAgo(ts),
            badge: data.status || 'New',
            badgeClass: 'new',
            timestamp: ts
          };
        });
        renderActivityFeed();
      });

    // 2. Recent Products
    window.fireDB.collection('products')
      .orderBy('createdAt', 'desc')
      .limit(3)
      .onSnapshot((snapshot) => {
        activityFeedState.products = snapshot.docs.map(doc => {
          const data = doc.data();
          const ts = data.createdAt ? data.createdAt.toMillis() : Date.now();
          return {
            icon: '🆕',
            iconClass: 'product',
            title: `Added: ${data.name}`,
            time: timeAgo(ts),
            badge: 'Success',
            badgeClass: 'delivered',
            timestamp: ts
          };
        });
        renderActivityFeed();
      });

    // 3. Low Stock Alerts
    window.fireDB.collection('products')
      .where('stock', '<=', 5)
      .limit(3)
      .onSnapshot((snapshot) => {
        activityFeedState.lowStock = snapshot.docs.map(doc => {
          const data = doc.data();
          // For low stock alert, we synthesize a timestamp or use updated time,
          // here we just use slightly older timestamp if not updated, or pin to now for active alerts.
          const ts = Date.now() - 1000; // Keep it very relevant
          return {
            icon: '🍎',
            iconClass: 'alert',
            title: `Low stock: ${data.name} (${data.stock} left)`,
            time: 'Needs attention',
            badge: 'Alert',
            badgeClass: 'alert',
            timestamp: ts
          };
        });
        renderActivityFeed();
      });
  }

  // ─── Card Press Feedback ───
  $$('.stat-card, .module-card').forEach((card) => {
    card.addEventListener('touchstart', () => { }, { passive: true });
  });





  // ─── Toast Notification ───
  function showToast(message, duration = 2000) {
    // Remove any existing toast
    const existing = document.querySelector('.toast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    toast.style.cssText = `
      position: fixed;
      bottom: 90px;
      left: 50%;
      transform: translateX(-50%) translateY(20px);
      background: var(--gray-900);
      color: #fff;
      padding: 12px 24px;
      border-radius: 12px;
      font-size: 13.5px;
      font-weight: 600;
      z-index: 1000;
      box-shadow: 0 8px 30px rgba(0,0,0,.2);
      opacity: 0;
      transition: all 300ms cubic-bezier(.22,1,.36,1);
      max-width: 340px;
      text-align: center;
      pointer-events: none;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
    `;

    if (message.includes('Uploading')) {
      toast.innerHTML = `
        <svg class="spinner" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" style="animation: spin 1s linear infinite"><circle cx="12" cy="12" r="10" stroke-opacity="0.2"/><path d="M12 2a10 10 0 0 1 10 10"/></svg>
        <span>${message}</span>
      `;
    }

    document.body.appendChild(toast);

    requestAnimationFrame(() => {
      toast.style.opacity = '1';
      toast.style.transform = 'translateX(-50%) translateY(0)';
    });

    if (duration !== Infinity) {
      setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(-50%) translateY(20px)';
        setTimeout(() => toast.remove(), 300);
      }, duration);
    }

    return toast; // Return toast element for manual removal
  }

  // ─── Notification Button ───
  $('#notificationBtn').addEventListener('click', () => {
    showToast('3 new notifications');
  });

  // ─── Settings Button ───
  $('#settingsBtn').addEventListener('click', () => {
    showToast('Opening Settings…');
  });

  // ─── Add Product Form Handler ───
  const addProductForm = $('#addProductForm');
  const imageUploadArea = $('#imageUploadArea');
  const productImagesInput = $('#productImages');
  const imagePreviewGrid = $('#imagePreviewGrid');
  let selectedImages = [];

  if (addProductForm) {
    const categoryHiddenInput = $('#productCategory');
    const categoryDropdownBtn = $('#categoryDropdownBtn');
    const categoryDropdownText = $('#categoryDropdownText');
    const categoryDropdownList = $('#categoryDropdownList');
    let categoryListOpen = false;

    const addCatModal = $('#addCategoryModal');
    const navAddCategory = $('#navAddCategory');
    const newCatInput = $('#newCatInput');
    const confirmCatBtn = $('#confirmCatBtn');
    const cancelCatBtn = $('#cancelCatBtn');
    const closeCatModal = $('#closeCatModal');

    // Persistent category list from Firestore
    let categoryList = [];
    const defaultCategories = ['Dairy & Bread', 'Snacks & Munchies', 'Cold Drinks', 'Fruits & Veggies', 'Sweet Tooth', 'Atta & Rice', 'Cleaning', 'Personal Care'];

    // Load categories from dedicated Firestore collection
    if (window.fireDB) {
      window.fireDB.collection('app_categories').orderBy('name').onSnapshot((snapshot) => {
        categoryList = [];
        snapshot.forEach(doc => {
          categoryList.push({ id: doc.id, ...doc.data() });
        });

        // Remove duplicates by name to be safe
        const uniqueCategories = [];
        const seen = new Set();
        for (const cat of categoryList) {
          if (!seen.has(cat.name?.toLowerCase())) {
            seen.add(cat.name?.toLowerCase());
            uniqueCategories.push(cat);
          }
        }
        categoryList = uniqueCategories;

        syncCategoryDropdowns();
      });
    }

    function syncCategoryDropdowns() {
      const instances = [
        {
          list: $('#categoryDropdownList'),
          text: $('#categoryDropdownText'),
          input: $('#productCategory'),
          container: $('#categoryDropdown')
        },
        {
          list: $('#editCategoryDropdownList'),
          text: $('#editCategoryDropdownText'),
          input: $('#editCategory'),
          container: $('#editCategoryDropdown')
        }
      ];

      instances.forEach(ins => {
        if (!ins.list) return;

        ins.list.innerHTML = categoryList.map(catObj => `
          <div class="cat-dropdown-item">
            <div style="display: flex; align-items: center; gap: 12px; flex: 1;">
              <div style="width: 8px; height: 8px; border-radius: 50%; background: var(--blue-400);"></div>
              <span class="cat-dropdown-name" data-cat="${catObj.name}">${catObj.name}</span>
            </div>
            <button type="button" class="cat-remove-btn" data-id="${catObj.id}" data-cat="${catObj.name}" title="Remove ${catObj.name}">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2.5"><path d="M18 6L6 18"/><path d="M6 6l12 12"/></svg>
            </button>
          </div>
        `).join('') + `
          <div class="cat-dropdown-add">
            <div style="width: 30px; height: 30px; border-radius: 8px; background: rgba(18,226,164,0.12); display: flex; align-items: center; justify-content: center; color: var(--teal-accent);">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            </div>
            <span style="font-size: 15px; font-weight: 700; color: var(--teal-accent);">Add New Category</span>
          </div>
        `;

        // Cleanup: delegation will handle these
      });
    }

    // --- ULTIMATE ROBUST CATEGORY LOGIC ---
    const setupCategoryListeners = (list, input, text) => {
      if (!list) return;

      list.addEventListener('click', async (e) => {
        // Prevent click from bubbling to document or toggle button
        e.stopPropagation();

        const target = e.target;
        const removeBtn = target.closest('.cat-remove-btn');
        const dropdownItem = target.closest('.cat-dropdown-item');
        const addBtn = target.closest('.cat-dropdown-add');

        if (removeBtn) {
          e.preventDefault();
          const catId = removeBtn.dataset.id;
          const catName = removeBtn.dataset.cat;

          if (window.fireDB && catId) {
            if (window.confirm(`Delete category "${catName}"?`)) {
              try {
                await window.fireDB.collection('app_categories').doc(catId).delete();
                showToast(`✓ Removed ${catName}`);
                if (input.value === catName) {
                  input.value = '';
                  text.textContent = 'Choose category';
                  text.style.color = 'var(--gray-400)';
                  text.style.fontWeight = '500';
                }
              } catch (err) { showToast("Error deleting"); }
            }
          }
          return;
        }

        if (dropdownItem) {
          const nameEl = dropdownItem.querySelector('.cat-dropdown-name');
          const cat = nameEl.dataset.cat;
          if (cat) {
            input.value = cat;
            text.textContent = cat;
            text.style.color = 'var(--gray-900)';
            text.style.fontWeight = '600';
            closeAllCategoryDropdowns();
          }
          return;
        }

        if (addBtn) {
          closeAllCategoryDropdowns();
          openAddCategoryModal();
        }
      });
    };

    // Apply listeners once
    setupCategoryListeners($('#categoryDropdownList'), $('#productCategory'), $('#categoryDropdownText'));
    setupCategoryListeners($('#editCategoryDropdownList'), $('#editCategory'), $('#editCategoryDropdownText'));

    function closeAllCategoryDropdowns() {
      const lists = $$('[id*="CategoryDropdownList"]');
      const drops = $$('[id*="CategoryDropdown"]');
      lists.forEach(l => l.style.display = 'none');
      drops.forEach(d => d.classList.remove('active'));
      const section = $('.form-section--active');
      if (section) section.classList.remove('form-section--active');
      categoryListOpen = false;
    }

    // Toggle logic for clicking outside
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.custom-dropdown')) {
        closeAllCategoryDropdowns();
      }
    });

    // Toggle for Add form
    categoryDropdownBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = categoryDropdownList.style.display === 'block';
      closeAllCategoryDropdowns();
      if (!isOpen) {
        categoryDropdownList.style.display = 'block';
        $('#categoryDropdown').classList.add('active');
        categoryDropdownBtn.closest('.form-section')?.classList.add('form-section--active');
      }
    });

    // Toggle for Edit form
    const editCategoryDropdownBtn = $('#editCategoryDropdownBtn');
    if (editCategoryDropdownBtn) {
      editCategoryDropdownBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const isOpen = $('#editCategoryDropdownList').style.display === 'block';
        closeAllCategoryDropdowns();
        if (!isOpen) {
          $('#editCategoryDropdownList').style.display = 'block';
          $('#editCategoryDropdown').classList.add('active');
        }
      });
    }

    // Note: Category is now accessible from within the Add Product form dropdown

    const openAddCategoryModal = () => {
      addCatModal.classList.add('active');
      newCatInput.value = '';
      setTimeout(() => newCatInput.focus(), 300);
    };

    // Close Modal Logic
    const closeModal = () => {
      addCatModal.classList.remove('active');
    };

    closeCatModal.addEventListener('click', closeModal);
    cancelCatBtn.addEventListener('click', closeModal);
    addCatModal.addEventListener('click', (e) => {
      if (e.target === addCatModal) closeModal();
    });

    // Confirm Add Category
    confirmCatBtn.addEventListener('click', () => {
      const newCatName = newCatInput.value.trim();

      if (newCatName !== '') {
        const capitalizedCat = newCatName.charAt(0).toUpperCase() + newCatName.slice(1);

        // Persistent check (Case Insensitive)
        const exists = categoryList.some(c => c.name?.toLowerCase() === capitalizedCat.toLowerCase());

        if (!exists) {
          if (window.fireDB) {
            window.fireDB.collection('app_categories').add({ name: capitalizedCat })
              .then(() => {
                showToast(`✓ Category "${capitalizedCat}" added`);
                // Auto-select the new category
                categoryHiddenInput.value = capitalizedCat;
                categoryDropdownText.textContent = capitalizedCat;
                categoryDropdownText.style.color = 'var(--gray-900)';
                categoryDropdownText.style.fontWeight = '600';
              })
              .catch(err => showToast("Error adding: " + err.message));
          }
        } else {
          categoryHiddenInput.value = capitalizedCat;
          categoryDropdownText.textContent = capitalizedCat;
          categoryDropdownText.style.color = 'var(--gray-900)';
          categoryDropdownText.style.fontWeight = '600';
          showToast('Category already exists');
        }
        addCatModal.classList.remove('active');
      } else {
        newCatInput.classList.add('shake');
        setTimeout(() => newCatInput.classList.remove('shake'), 400);
      }
    });

    // Image Upload - Click to browse
    imageUploadArea.addEventListener('click', () => {
      productImagesInput.click();
    });

    // Image Upload - File input change
    productImagesInput.addEventListener('change', (e) => {
      const files = Array.from(e.target.files);
      handleImageUpload(files);
    });

    // Drag and drop
    imageUploadArea.addEventListener('dragover', (e) => {
      e.preventDefault();
      imageUploadArea.style.borderColor = 'var(--teal-accent)';
      imageUploadArea.style.background = 'var(--teal-accent-glare)';
    });

    imageUploadArea.addEventListener('dragleave', () => {
      imageUploadArea.style.borderColor = 'var(--gray-200)';
      imageUploadArea.style.background = 'var(--gray-25)';
    });

    imageUploadArea.addEventListener('drop', (e) => {
      e.preventDefault();
      imageUploadArea.style.borderColor = 'var(--gray-200)';
      imageUploadArea.style.background = 'var(--gray-25)';

      const files = Array.from(e.dataTransfer.files).filter(f => f.type.startsWith('image/'));
      handleImageUpload(files);
    });

    // Handle image upload
    function handleImageUpload(files) {
      const maxImages = 5;
      const remainingSlots = maxImages - selectedImages.length;
      const filesToAdd = files.slice(0, remainingSlots);

      if (files.length > remainingSlots) {
        showToast(`Maximum ${maxImages} images allowed`);
      }

      filesToAdd.forEach(file => {
        const reader = new FileReader();
        reader.onload = (e) => {
          selectedImages.push({
            name: file.name,
            src: e.target.result,
            file: file
          });
          renderImagePreview();
        };
        reader.readAsDataURL(file);
      });
    }

    // Render image preview grid
    function renderImagePreview() {
      imagePreviewGrid.innerHTML = '';

      selectedImages.forEach((img, index) => {
        const div = document.createElement('div');
        div.className = 'image-item';
        div.innerHTML = `
          <img src="${img.src}" alt="Product image ${index + 1}" />
          <div class="image-item-overlay">
            <button class="image-remove-btn" type="button" data-index="${index}">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
          </div>
        `;
        imagePreviewGrid.appendChild(div);
      });

      // Add remove button listeners
      $$('.image-remove-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.preventDefault();
          const index = parseInt(btn.dataset.index);
          selectedImages.splice(index, 1);
          renderImagePreview();
        });
      });
    }

    // External URL handling
    const externalImageUrl = $('#externalImageUrl');
    const addUrlImgBtn = $('#addUrlImgBtn');

    if (addUrlImgBtn) {
      addUrlImgBtn.addEventListener('click', () => {
        const url = externalImageUrl.value.trim();
        if (url) {
          selectedImages.push({
            name: 'External Image',
            src: url,
            file: null // No local file
          });
          renderImagePreview();
          externalImageUrl.value = '';
          showToast('✓ Image URL added');
        } else {
          showToast('Please paste a valid URL');
        }
      });
    }

    // Form submission
    addProductForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const submitBtn = addProductForm.querySelector('.btn-save-product');
      const originalBtnContent = submitBtn.innerHTML;

      // Collect form data
      const productData = {
        title: $('#productTitle').value,
        category: $('#productCategory').value,
        unit: $('#productUnit').value,
        description: $('#productDesc').value,
        mrp: $('#productMRP').value,
        sellingPrice: $('#productSellingPrice').value,
        sku: $('#productSKU').value,
        stock: $('#productStock').value,
        imageCount: selectedImages.length
      };

      console.log("Submitting Product Data:", productData);

      // Validation
      if (!productData.title || !productData.category || !productData.unit ||
        !productData.mrp || !productData.sellingPrice || !productData.sku) {
        showToast('Please fill in all required fields (Title, Category, Unit, Prices, SKU)');
        return;
      }

      if (selectedImages.length === 0) {
        showToast('Please upload an image or paste an Image URL');
        return;
      }

      if (parseFloat(productData.sellingPrice) > parseFloat(productData.mrp)) {
        showToast('Selling price cannot be higher than MRP');
        return;
      }

      // ─── Save to Firestore ───
      if (window.fireDB) {
        let loadingToast = null;
        try {
          // Set loading state
          submitBtn.disabled = true;
          submitBtn.style.opacity = '0.7';
          submitBtn.innerHTML = `<svg class="spinner" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" style="animation: spin 1s linear infinite; margin-right: 8px;"><path d="M12 2a10 10 0 0 1 10 10"/></svg> Saving...`;

          loadingToast = showToast('Uploading product images...', Infinity);

          let imageUrls = [];

          // Upload all selected images with a timeout mechanism
          try {
            console.log("Starting image uploads for", selectedImages.length, "images");
            for (const img of selectedImages) {
              if (img.file) {
                const fileName = `products/${Date.now()}_${img.file.name}`;

                // Use a very short timeout (3s) for local development CORS issues
                const uploadPromise = uploadFileToStorage(img.file, fileName);
                const timeoutPromise = new Promise((_, reject) =>
                  setTimeout(() => reject(new Error('CORS_TIMEOUT')), 3000)
                );

                try {
                  const url = await Promise.race([uploadPromise, timeoutPromise]);
                  if (url) {
                    imageUrls.push(url);
                    console.log("Uploaded image:", url);
                  }
                } catch (pError) {
                  if (pError.message === 'CORS_TIMEOUT') {
                    console.warn("Image upload timed out (likely CORS). Proceeding with placeholder fallback.");
                    showToast('⚠️ Image upload failed (CORS). Saving product with placeholder...', 4000);
                    // We don't throw here, just continue to save the metadata
                  } else {
                    throw pError;
                  }
                }
              } else if (img.src && img.src.startsWith('http')) {
                imageUrls.push(img.src);
              }
            }
          } catch (uploadErr) {
            console.error("Critical Upload failure:", uploadErr);
            showToast('⚠️ Image upload failed. Saving metadata only.', 3000);
            // Continue to save metadata
          }

          const firestoreProduct = {
            name: productData.title.trim(),
            category: productData.category.trim(),
            weight: productData.unit,
            description: productData.description || '',
            price: parseFloat(productData.sellingPrice),
            mrp: parseFloat(productData.mrp),
            sku: productData.sku.trim(),
            stock: parseInt(productData.stock) || 0,
            image: imageUrls[0] || 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?w=800&q=80',
            images: imageUrls,
            createdAt: firebase.firestore.FieldValue.serverTimestamp(),
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
          };

          console.log("Saving to Firestore:", firestoreProduct);
          const docRef = await window.fireDB.collection('products').add(firestoreProduct);
          console.log("Product saved successfully with ID:", docRef.id);

          // Remove loading toast before showing success
          if (loadingToast) loadingToast.remove();

          if (imageUrls.length === 0 && selectedImages.length > 0) {
            showToast('✓ Product saved (without images due to CORS)', 5000);
          } else {
            showToast('✓ Saved successfully!', 3000);
          }

          // Reset form
          addProductForm.reset();
          selectedImages = [];
          renderImagePreview();
          productImagesInput.value = '';

          // Explicitly reset custom dropdown
          $('#categoryDropdownText').textContent = 'Choose category';
          $('#categoryDropdownText').style.color = 'var(--gray-400)';
          $('#categoryDropdownText').style.fontWeight = '500';
          $('#productCategory').value = '';

          // Navigate to all products to show the result
          setTimeout(() => {
            switchTab('allProducts');
            if (navigator.vibrate) navigator.vibrate([40, 30, 40]);
          }, 1000);

        } catch (err) {
          console.error("Save Process Error Details:", err);

          if (loadingToast) loadingToast.remove();

          // Specialized feedback for common issues
          let userMessage = err.message;
          if (err.message.includes('CORS')) {
            userMessage = 'Upload failed: CORS Policy Error. Run the fix-cors command in your terminal.';
          } else if (err.code === 'storage/unauthorized') {
            userMessage = 'Permission denied: Please check your Firebase Storage rules.';
          }

          showToast('Error: ' + userMessage, 5000);
        } finally {
          submitBtn.disabled = false;
          submitBtn.style.opacity = '1';
          submitBtn.innerHTML = originalBtnContent;
          if (loadingToast) loadingToast.remove(); // Safety double cleanup
        }
      } else {
        showToast('Firebase not initialized. Check your internet or config.');
      }
    });

  }

  // ─── Rider Management Handlers (Dynamic) ───
  window.handleRiderAction = function (action, riderId, riderName, phone) {
    if (action === 'call') {
      showToast(`Initiating call with ${riderName}…`);
      if (phone) window.location.href = `tel:${phone}`;
    } else if (action === 'track') {
      showToast(`Opening live tracker for ${riderName}…`);
    } else if (action === 'remove') {
      if (confirm(`Remove ${riderName} from active riders?`)) {
        if (window.fireDB && riderId) {
          window.fireDB.collection('riders').doc(riderId).delete()
            .then(() => showToast(`✓ Rider ${riderName} removed from fleet`))
            .catch(err => showToast(`Error removing: ${err.message}`));
        }
      }
    }

    // Haptic feedback
    if (navigator.vibrate) navigator.vibrate(20);
  };

  window.toggleRiderBlock = function (checkbox, riderId, riderName) {
    if (window.fireDB && riderId) {
      window.fireDB.collection('riders').doc(riderId).update({
        isBlocked: checkbox.checked
      }).then(() => {
        if (checkbox.checked) showToast(`ID Blocked: ${riderName} restricted`);
        else showToast(`ID Unblocked: ${riderName} access restored`);
      }).catch(err => showToast("Error updating status"));
    }
    if (navigator.vibrate) navigator.vibrate([20, 50, 20]);
  };

  // ─── Interactive Card Handlers ───
  function initInteractions() {
    // Dashboard Cards
    const revenueCard = $('#revenueCard');
    const ordersCard = $('#ordersCard');
    const deliveryCard = $('#deliveryCard');
    const viewActivityBtn = $('#viewActivityBtn');

    if (revenueCard) {
      revenueCard.addEventListener('click', () => {
        showToast('Viewing detailed revenue analytics…');
        if (navigator.vibrate) navigator.vibrate(10);
      });
      revenueCard.style.cursor = 'pointer';
    }

    if (ordersCard) {
      ordersCard.addEventListener('click', () => {
        showToast('Opening Live Orders monitor…');
        if (navigator.vibrate) navigator.vibrate(10);
      });
      ordersCard.style.cursor = 'pointer';
    }

    if (deliveryCard) {
      deliveryCard.addEventListener('click', () => {
        switchTab('manageDelivery');
        if (navigator.vibrate) navigator.vibrate(15);
      });
      deliveryCard.style.cursor = 'pointer';
    }

    if (viewActivityBtn) {
      viewActivityBtn.addEventListener('click', () => {
        showToast('Activity log is up to date.');
        if (navigator.vibrate) navigator.vibrate(5);
      });
    }

    // Delivery Fleet Status Cards
    $$('.delivery-stat-card').forEach(card => {
      card.addEventListener('click', function () {
        const type = this.querySelector('.delivery-stat-card__label')?.textContent || 'riders';
        showToast(`Filtering for ${type}…`);
        if (navigator.vibrate) navigator.vibrate(10);
      });
      card.style.cursor = 'pointer';
    });

    // Add Rider Button
    $$('.section-action').forEach(btn => {
      if (btn.textContent.includes('Add Rider')) {
        btn.addEventListener('click', () => {
          populateRiderDetails({}); // Empty obj clears form
          switchTab('riderProfileDetails');
          if (navigator.vibrate) navigator.vibrate(20);
        });
      }
    });

    // ─── Rider Details Page Logic ───
    const backToDelivery = $('#backToDelivery');
    const saveRiderDetailBtn = $('#saveRiderDetailBtn');

    // Page fields
    let currentRiderId = null;
    const editRiderName = $('#editRiderName');
    const editRiderPhone = $('#editRiderPhone');
    const editRiderVehicle = $('#editRiderVehicle');
    const editRiderAadhar = $('#editRiderAadhar');
    const editRiderStatus = $('#editRiderStatus');

    // Summary fields
    const detailRiderName = $('#detailRiderName');
    const detailRiderAvatar = $('#detailRiderAvatar');
    const detailRiderStatusPill = $('#detailRiderStatusPill');

    function populateRiderDetails(riderData) {
      currentRiderId = riderData.id || null;
      // Summary section
      detailRiderName.textContent = riderData.name || 'New Rider';
      detailRiderAvatar.textContent = (riderData.name || 'R').charAt(0);

      // Update status pill class
      const stat = riderData.status || 'offline';
      detailRiderStatusPill.className = `status-pill status-pill--${stat}`;
      detailRiderStatusPill.textContent = stat.charAt(0).toUpperCase() + stat.slice(1);

      // Form fields
      editRiderName.value = riderData.name || '';
      editRiderPhone.value = riderData.phone || '';
      editRiderVehicle.value = riderData.vehicle || '';
      editRiderAadhar.value = riderData.aadhar || '';
      editRiderStatus.value = riderData.status || 'offline';

      // Reset photo previews and badges when switching riders
      $$('.doc-preview').forEach(p => {
        p.classList.add('hidden');
        p.style.backgroundImage = '';
      });
      $$('.doc-success-badge').forEach(b => {
        b.classList.add('hidden');
      });
    }

    window.openRiderEditor = function (encodedRider) {
      try {
        const d = JSON.parse(decodeURIComponent(encodedRider));
        populateRiderDetails(d);
        switchTab('riderProfileDetails');
        if (navigator.vibrate) navigator.vibrate(15);
      } catch (e) { }
    }

    // ─── Dynamic Live Rider List ───
    const riderListContainer = $('#riderListContainer');
    if (window.fireDB && riderListContainer) {
      window.fireDB.collection('riders').orderBy('name').onSnapshot((snapshot) => {
        let offlineCount = 0;
        let busyCount = 0;
        let onlineCount = 0;

        function updateStats() {
          const activeCards = $$('.delivery-stat-card');
          if (activeCards[0]) activeCards[0].querySelector('.delivery-stat-card__value').textContent = onlineCount;
          if (activeCards[1]) activeCards[1].querySelector('.delivery-stat-card__value').textContent = busyCount;
          if (activeCards[2]) activeCards[2].querySelector('.delivery-stat-card__value').textContent = offlineCount;
          if ($('#deliveryValue')) $('#deliveryValue').textContent = snapshot.size;
        }

        riderListContainer.innerHTML = '';

        if (snapshot.empty) {
          riderListContainer.innerHTML = '<p style="text-align: center; color: var(--gray-400); font-size: 14px; padding: 20px 0;">No active riders yet</p>';
          updateStats();
          return;
        }

        snapshot.forEach(doc => {
          const rider = { id: doc.id, ...doc.data() };

          if (rider.status === 'offline') offlineCount++;
          else if (rider.status === 'busy') busyCount++;
          else onlineCount++;

          const card = document.createElement('div');
          card.className = `rider-card ${rider.isBlocked ? 'blocked' : ''}`;

          let batteryStat = rider.status === 'offline' ? 'low' : 'good';
          let batteryTxt = rider.status === 'offline' ? '0%' : '85%';

          card.innerHTML = `
            <div class="rider-card__header" style="cursor:pointer;" onclick="openRiderEditor('${encodeURIComponent(JSON.stringify(rider))}')">
              <div class="rider-card__avatar-wrap">
                <div style="width: 48px; height: 48px; border-radius: 50%; background: #e0f2fe; color: #0284c7; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 18px;">
                  ${rider.name.charAt(0).toUpperCase()}
                </div>
                <div class="rider-card__status-dot rider-card__status-dot--${rider.status}"></div>
              </div>
              <div class="rider-card__info">
                <h3 class="rider-card__name">${rider.name}</h3>
                <span class="rider-card__order-id">${rider.status === 'offline' ? 'Unavailable' : (rider.vehicle || 'On Duty')}</span>
              </div>
            </div>
            
            <div class="rider-card__metrics">
              <div class="rider-metric rider-metric--battery ${batteryStat}">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="1" y="6" width="18" height="12" rx="2"/><path d="M23 13V11"/></svg>
                <span>${batteryTxt}</span>
              </div>
              <div class="rider-metric rider-metric--network">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M2 20h.01"/><path d="M7 20v-4h.01"/><path d="M12 20v-8h.01"/><path d="M17 20V8h.01"/><path d="M22 20V4h.01"/></svg>
                <span>${rider.status === 'offline' ? 'Offline' : 'Strong'}</span>
              </div>
            </div>
            
            <div class="rider-card__actions">
              <button class="rider-btn rider-btn--call" onclick="handleRiderAction('call', '${rider.id}', '${rider.name}', '${rider.phone || ''}')">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
                Call Rider
              </button>
              <button class="rider-btn rider-btn--remove" onclick="handleRiderAction('remove', '${rider.id}', '${rider.name}')" title="Remove Rider">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>
              </button>
            </div>
            
            <div class="rider-card__block-toggle">
              <span class="rider-card__block-label">Restrict Access</span>
              <label class="toggle-switch">
                <input type="checkbox" onchange="toggleRiderBlock(this, '${rider.id}', '${rider.name}')" ${rider.isBlocked ? 'checked' : ''} />
                <span class="toggle-slider"></span>
              </label>
            </div>
          `;
          riderListContainer.appendChild(card);
        });

        // Update top-level dashboard numbers
        updateStats();
      });
    }

    // ─── Rider Photo Upload Logic (Robust) ───
    const riderFiles = { aadhar: null, license: null };

    function initRiderPhotoUploads() {
      const uploadCards = $$('.doc-upload-card');

      uploadCards.forEach(card => {
        const input = card.querySelector('.hidden-file-input');
        const preview = card.querySelector('.doc-preview');
        const badge = card.querySelector('.doc-success-badge');

        if (!card || !input) return;

        // Force reset input on click to allow re-uploading same file
        card.addEventListener('click', (e) => {
          input.value = '';
          input.click();
          if (navigator.vibrate) navigator.vibrate(10);
        });

        // Prevent recursion
        input.addEventListener('click', (e) => e.stopPropagation());

        input.addEventListener('change', (e) => {
          const file = e.target.files[0];
          if (file && file.type.startsWith('image/')) {
            const docType = card.dataset.doc;
            riderFiles[docType] = file;

            const reader = new FileReader();
            reader.onload = (event) => {
              // Update Preview
              preview.style.backgroundImage = `url(${event.target.result})`;
              preview.classList.remove('hidden');

              // Show Success Badge
              if (badge) badge.classList.remove('hidden');

              showToast(`✓ ${docType === 'aadhar' ? 'Aadhar' : 'License'} Uploaded`);
              if (navigator.vibrate) navigator.vibrate([20, 50, 20]);
            };
            reader.readAsDataURL(file);
          }
        });
      });
    }

    initRiderPhotoUploads();

    if (backToDelivery) {
      backToDelivery.addEventListener('click', () => {
        switchTab('manageDelivery');
      });
    }

    if (saveRiderDetailBtn) {
      saveRiderDetailBtn.addEventListener('click', async () => {
        const name = editRiderName.value.trim();
        if (!name) {
          showToast('Name is required');
          return;
        }

        try {
          showToast('Processing documents...');
          const payload = {
            name: name,
            phone: editRiderPhone.value.trim(),
            vehicle: editRiderVehicle.value.trim(),
            aadhar: editRiderAadhar.value.trim(),
            status: editRiderStatus.value,
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
          };

          // Upload documents if selected
          if (riderFiles.aadhar) {
            const aadharPath = `riders/${name.replace(/\s+/g, '_')}_aadhar_${Date.now()}`;
            payload.aadharUrl = await uploadFileToStorage(riderFiles.aadhar, aadharPath);
          }
          if (riderFiles.license) {
            const licensePath = `riders/${name.replace(/\s+/g, '_')}_license_${Date.now()}`;
            payload.licenseUrl = await uploadFileToStorage(riderFiles.license, licensePath);
          }

          if (window.fireDB) {
            if (currentRiderId) {
              // Edit existing
              await window.fireDB.collection('riders').doc(currentRiderId).update(payload);
              showToast(`✓ Profile for ${name} updated successfully!`);
            } else {
              // Add new
              payload.createdAt = firebase.firestore.FieldValue.serverTimestamp();
              payload.isBlocked = false;
              await window.fireDB.collection('riders').add(payload);
              showToast(`✓ Rider ${name} created successfully!`);
            }

            // Clear file state
            riderFiles.aadhar = null;
            riderFiles.license = null;

            if (navigator.vibrate) navigator.vibrate([20, 40]);
            setTimeout(() => switchTab('manageDelivery'), 600);
          }
        } catch (err) {
          showToast(`Error saving: ${err.message}`);
        }
      });
    }

    // Ripple effect simulation for cards
    $$('.stat-card, .delivery-stat-card, .rider-card').forEach(card => {
      card.addEventListener('mousedown', function (e) {
        this.style.transform = 'scale(0.98)';
        this.style.transition = 'transform 0.1s';
      });
      card.addEventListener('mouseup', function (e) {
        this.style.transform = '';
      });
      card.addEventListener('mouseleave', function (e) {
        this.style.transform = '';
      });
    });
  }

  initInteractions();

  // ─── ALL PRODUCTS TAB LOGIC ───
  let allProductsCache = [];

  function initAllProductsTab() {
    if (!window.fireDB) return;

    const container = $('#productListContainer');
    const searchInput = $('#productSearchInput');
    const totalCount = $('#totalProductCount');
    const catCount = $('#totalCategoryCount');
    const stockCount = $('#totalStockValue');

    // Real-time listener for all products
    window.fireDB.collection('products').onSnapshot((snapshot) => {
      allProductsCache = [];
      snapshot.forEach(doc => {
        allProductsCache.push({ id: doc.id, ...doc.data() });
      });

      // Update stats
      totalCount.textContent = allProductsCache.length;
      const categories = new Set(allProductsCache.map(p => p.category));
      catCount.textContent = categories.size;
      const inStock = allProductsCache.filter(p => (p.stock || 0) > 0).length;
      stockCount.textContent = inStock;

      renderProductList(allProductsCache);
    });

    // Search functionality
    searchInput.addEventListener('input', function () {
      const q = this.value.toLowerCase().trim();
      if (!q) {
        renderProductList(allProductsCache);
        return;
      }
      const filtered = allProductsCache.filter(p =>
        (p.name || '').toLowerCase().includes(q) ||
        (p.category || '').toLowerCase().includes(q) ||
        (p.sku || '').toLowerCase().includes(q)
      );
      renderProductList(filtered);
    });
  }

  function renderProductList(products) {
    const container = $('#productListContainer');
    const emptyState = $('#productsEmptyState');
    
    if (products.length === 0) {
      container.innerHTML = '';
      if (emptyState) emptyState.style.display = 'block';
      return;
    }

    if (emptyState) emptyState.style.display = 'none';

    container.innerHTML = products.map(p => {
      const discount = p.mrp && p.mrp > p.price ? Math.round(((p.mrp - p.price) / p.mrp) * 100) : 0;
      const stockColor = (p.stock || 0) > 10 ? 'var(--green-500)' : (p.stock || 0) > 0 ? 'var(--orange-500)' : 'var(--red-500)';
      
      return `
        <tr>
          <td>
            <div style="display: flex; align-items: center; gap: 12px;">
              <img src="${p.image || 'https://via.placeholder.com/48'}" class="table-img" onerror="this.src='https://via.placeholder.com/48'" />
              <div>
                <div style="font-weight: 700; color: var(--gray-900);">${p.name || 'Untitled'}</div>
                <div style="font-size: 11px; color: var(--gray-400);">${p.sku || 'No SKU'}</div>
              </div>
            </div>
          </td>
          <td>
            <span style="font-size: 12px; font-weight: 600; color: var(--gray-600); background: var(--gray-50); padding: 4px 8px; border-radius: 6px;">${p.category || 'Uncategorized'}</span>
          </td>
          <td>
            <div style="font-weight: 700; color: var(--gray-900);">₹${p.price || 0}</div>
            ${p.mrp && p.mrp > p.price ? `<div style="font-size: 11px; color: var(--gray-400); text-decoration: line-through;">₹${p.mrp}</div>` : ''}
          </td>
          <td>
            <div style="font-weight: 600; color: ${stockColor};">${p.stock || 0} ${p.weight || 'pcs'}</div>
          </td>
          <td>
            <span class="status-pill status-pill--${(p.stock || 0) > 0 ? 'online' : 'offline'}" style="font-size: 11px;">
              ${(p.stock || 0) > 0 ? 'In Stock' : 'Out of Stock'}
            </span>
          </td>
          <td>
            <div class="table-actions">
              <button class="btn-table-icon" onclick="openEditProduct('${p.id}')" title="Edit">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
              </button>
              <button class="btn-table-icon btn-table-icon--danger" onclick="deleteProduct('${p.id}', '${(p.name || '').replace(/'/g, "\\'")}')" title="Delete">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
              </button>
            </div>
          </td>
        </tr>`;
    }).join('');
  }

  // ─── Edit Product Functions (Global) ───
  window.openEditProduct = function (productId) {
    const product = allProductsCache.find(p => p.id === productId);
    if (!product) return;

    $('#editProductId').value = productId;
    $('#editName').value = product.name || '';

    // Set Category in Custom Dropdown
    const cat = product.category || '';
    const catInput = $('#editCategory');
    const catText = $('#editCategoryDropdownText');

    if (catInput && catText) {
      catInput.value = cat;
      if (cat) {
        catText.textContent = cat;
        catText.style.color = 'var(--gray-900)';
        catText.style.fontWeight = '600';
      } else {
        catText.textContent = 'Choose category';
        catText.style.color = 'var(--gray-400)';
        catText.style.fontWeight = '500';
      }
    }

    $('#editPrice').value = product.price || '';
    $('#editMrp').value = product.mrp || '';
    $('#editWeight').value = product.weight || '';
    $('#editStock').value = product.stock || '';
    $('#editDesc').value = product.description || '';
    $('#editImage').value = product.image || '';

    if (product.image) {
      $('#editImagePreview').style.display = 'block';
      $('#editImagePreviewImg').src = product.image;
    } else {
      $('#editImagePreview').style.display = 'none';
    }

    $('#editProductModal').classList.add('active');
  };

  window.deleteProduct = function (productId, productName) {
    if (!confirm(`Delete "${productName}"? This cannot be undone.`)) return;

    window.fireDB.collection('products').doc(productId).delete()
      .then(() => {
        showToast(`✓ "${productName}" deleted`);
      })
      .catch(err => {
        showToast('Error deleting: ' + err.message);
      });
  };

  // Edit Modal Handlers
  const editModal = $('#editProductModal');
  const closeEditModal = $('#closeEditModal');
  const cancelEditBtn = $('#cancelEditBtn');
  const saveEditBtn = $('#saveEditBtn');

  const closeEdit = () => editModal.classList.remove('active');
  if (closeEditModal) closeEditModal.addEventListener('click', closeEdit);
  if (cancelEditBtn) cancelEditBtn.addEventListener('click', closeEdit);
  if (editModal) editModal.addEventListener('click', (e) => { if (e.target === editModal) closeEdit(); });

  // Image URL preview
  const editImageInput = $('#editImage');
  if (editImageInput) {
    editImageInput.addEventListener('input', function () {
      const url = this.value.trim();
      if (url) {
        $('#editImagePreview').style.display = 'block';
        $('#editImagePreviewImg').src = url;
      } else {
        $('#editImagePreview').style.display = 'none';
      }
    });
  }

  if (saveEditBtn) {
    saveEditBtn.addEventListener('click', () => {
      const productId = $('#editProductId').value;
      if (!productId) return;

      const updates = {
        name: $('#editName').value.trim(),
        category: $('#editCategory').value.trim(), // Pull from hidden input
        price: parseFloat($('#editPrice').value) || 0,
        mrp: parseFloat($('#editMrp').value) || 0,
        weight: $('#editWeight').value.trim(),
        stock: parseInt($('#editStock').value) || 0,
        description: $('#editDesc').value.trim(),
        image: $('#editImage').value.trim()
      };

      if (!updates.name) {
        showToast('Product name is required');
        return;
      }

      if (!updates.category) {
        showToast('Please select a category');
        return;
      }

      window.fireDB.collection('products').doc(productId).update(updates)
        .then(() => {
          showToast(`✓ "${updates.name}" updated successfully`);
          closeEdit();
        })
        .catch(err => {
          showToast('Error saving: ' + err.message);
        });
    });
  }

  initAllProductsTab();

  // ═══════════════════════════════════════════════════════════════
  // ORDERS TAB LOGIC — Live Firestore Orders Management
  // ═══════════════════════════════════════════════════════════════

  let allOrdersCache = [];
  let currentOrderFilter = 'all';

  function initOrdersTab() {
    if (!window.fireDB) return;

    const container = $('#ordersListContainer');
    const filterBar = $('#ordersFilterBar');

    // Filter chip click handlers
    if (filterBar) {
      filterBar.addEventListener('click', (e) => {
        const chip = e.target.closest('.order-filter-chip');
        if (!chip) return;

        // Update active state
        filterBar.querySelectorAll('.order-filter-chip').forEach(c => c.classList.remove('active'));
        chip.classList.add('active');

        currentOrderFilter = chip.dataset.filter;
        renderOrdersList(getFilteredOrders());
      });
    }

    // Real-time listener for ALL orders
    window.fireDB.collection('orders')
      .orderBy('createdAt', 'desc')
      .onSnapshot((snapshot) => {
        allOrdersCache = [];
        snapshot.forEach(doc => {
          allOrdersCache.push({ id: doc.id, ...doc.data() });
        });

        updateOrderStats();
        renderOrdersList(getFilteredOrders());
      });
  }

  function getFilteredOrders() {
    if (currentOrderFilter === 'all') return allOrdersCache;
    return allOrdersCache.filter(o => o.status === currentOrderFilter);
  }

  function updateOrderStats() {
    const pending = allOrdersCache.filter(o => o.status === 'Pending').length;
    const active = allOrdersCache.filter(o => ['Accepted', 'PickedUp', 'Delivering'].includes(o.status)).length;
    const delivered = allOrdersCache.filter(o => o.status === 'Delivered').length;

    const pendingEl = $('#ordersPendingCount');
    const activeEl = $('#ordersActiveCount');
    const deliveredEl = $('#ordersDeliveredCount');

    if (pendingEl) pendingEl.textContent = pending;
    if (activeEl) activeEl.textContent = active;
    if (deliveredEl) deliveredEl.textContent = delivered;
  }

  function formatOrderTime(ts) {
    if (!ts) return 'Just now';
    try {
      const date = ts.toDate ? ts.toDate() : new Date(ts);
      return date.toLocaleString('en-IN', {
        day: 'numeric', month: 'short',
        hour: 'numeric', minute: '2-digit', hour12: true
      });
    } catch { return 'Just now'; }
  }

  function getStatusPillClass(status) {
    const map = {
      'Pending': 'pending',
      'Accepted': 'accepted',
      'PickedUp': 'pickedup',
      'Delivering': 'delivering',
      'Delivered': 'delivered',
      'Cancelled': 'cancelled'
    };
    return map[status] || 'pending';
  }

  function getNextStatusAction(status) {
    const transitions = {
      'Pending': { label: 'Accept Order', next: 'Accepted' },
      'Accepted': { label: 'Mark Picked Up', next: 'PickedUp' },
      'PickedUp': { label: 'Start Delivery', next: 'Delivering' },
      'Delivering': { label: 'Mark Delivered', next: 'Delivered' }
    };
    return transitions[status] || null;
  }

  function renderOrdersList(orders) {
    const container = $('#ordersListContainer');
    const emptyState = $('#ordersEmptyState');
    if (!container) return;

    if (orders.length === 0) {
      container.innerHTML = '';
      if (emptyState) emptyState.style.display = 'block';
      return;
    }

    if (emptyState) emptyState.style.display = 'none';

    container.innerHTML = orders.map((order, idx) => {
      const statusClass = getStatusPillClass(order.status);
      const nextAction = getNextStatusAction(order.status);
      const total = order.total || 0;
      const orderId = order.id.slice(-6).toUpperCase();

      let actionsHtml = '';
      if (order.status !== 'Delivered' && order.status !== 'Cancelled') {
        if (nextAction) {
          actionsHtml += `<button class="btn-table-icon" onclick="updateAdminOrderStatus('${order.id}', '${nextAction.next}')" title="${nextAction.label}">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>
          </button>`;
        }
        actionsHtml += `<button class="btn-table-icon btn-table-icon--danger" onclick="updateAdminOrderStatus('${order.id}', 'Cancelled')" title="Cancel Order">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>`;
      }

      return `
        <tr>
          <td><span style="font-weight: 700; color: var(--gray-900);">#${orderId}</span></td>
          <td><span style="font-size: 13px; color: var(--gray-500);">${formatOrderTime(order.createdAt)}</span></td>
          <td>
            <div style="font-weight: 600; color: var(--gray-900);">${order.customerName || 'Customer'}</div>
            <div style="font-size: 11px; color: var(--gray-400); max-width: 150px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${order.customerAddress || 'No address'}</div>
          </td>
          <td>
            <span class="status-pill-order status-pill-order--${statusClass}" style="font-size: 11px;">${order.status || 'Pending'}</span>
          </td>
          <td><span style="font-weight: 700; color: var(--gray-900);">₹${total}</span></td>
          <td>
            <div class="table-actions">
              ${actionsHtml}
              <button class="btn-table-icon" onclick="showToast('Order details coming soon...')" title="View Details">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
              </button>
            </div>
          </td>
        </tr>`;
    }).join('');
  }

  // Global function for order status updates from admin
  window.updateAdminOrderStatus = function (orderId, newStatus) {
    if (!window.fireDB) return;

    const confirmMsg = newStatus === 'Cancelled'
      ? 'Are you sure you want to cancel this order?'
      : `Update order status to "${newStatus}"?`;

    if (!confirm(confirmMsg)) return;

    window.fireDB.collection('orders').doc(orderId).update({
      status: newStatus,
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    })
      .then(() => {
        showToast(`✓ Order updated to ${newStatus}`);
        if (navigator.vibrate) navigator.vibrate([20, 30]);
      })
      .catch(err => {
        showToast('Error updating order: ' + err.message);
      });
  };

  initOrdersTab();

})();
