// script.js
class BookManager {
    constructor() {
        this.books = JSON.parse(localStorage.getItem('books')) || [];
        this.currentEditId = null;
        
        this.initElements();
        this.initEventListeners();
        this.render();
        this.updateStats();
    }

    initElements() {
        this.elements = {
            grid: document.getElementById('booksGrid'),
            emptyState: document.getElementById('emptyState'),
            modal: document.getElementById('bookModal'),
            form: document.getElementById('bookForm'),
            searchInput: document.getElementById('searchInput'),
            statusFilter: document.getElementById('statusFilter'),
            sortFilter: document.getElementById('sortFilter'),
            toast: document.getElementById('toast'),
            stats: {
                total: document.getElementById('totalBooks'),
                reading: document.getElementById('readingBooks'),
                completed: document.getElementById('completedBooks'),
                toread: document.getElementById('toReadBooks')
            }
        };
    }

    initEventListeners() {
        // Add book button
        document.getElementById('addBookBtn').addEventListener('click', () => this.openModal());
        
        // Close modal
        document.getElementById('closeModal').addEventListener('click', () => this.closeModal());
        document.getElementById('cancelBtn').addEventListener('click', () => this.closeModal());
        
        // Close modal on outside click
        this.elements.modal.addEventListener('click', (e) => {
            if (e.target === this.elements.modal) this.closeModal();
        });

        // Form submission
        this.elements.form.addEventListener('submit', (e) => this.handleSubmit(e));

        // Search and filters
        this.elements.searchInput.addEventListener('input', () => this.render());
        this.elements.statusFilter.addEventListener('change', () => this.render());
        this.elements.sortFilter.addEventListener('change', () => this.render());

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.elements.modal.classList.contains('active')) {
                this.closeModal();
            }
        });
    }

    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }

    saveToStorage() {
        localStorage.setItem('books', JSON.stringify(this.books));
    }

    getFilteredBooks() {
        let filtered = [...this.books];
        
        // Search filter
        const searchTerm = this.elements.searchInput.value.toLowerCase();
        if (searchTerm) {
            filtered = filtered.filter(book => 
                book.title.toLowerCase().includes(searchTerm) ||
                book.author.toLowerCase().includes(searchTerm) ||
                (book.genre && book.genre.toLowerCase().includes(searchTerm))
            );
        }

        // Status filter
        const statusFilter = this.elements.statusFilter.value;
        if (statusFilter !== 'all') {
            filtered = filtered.filter(book => book.status === statusFilter);
        }

        // Sort
        const sortBy = this.elements.sortFilter.value;
        filtered.sort((a, b) => {
            switch(sortBy) {
                case 'newest': return b.createdAt - a.createdAt;
                case 'oldest': return a.createdAt - b.createdAt;
                case 'rating': return b.rating - a.rating;
                case 'title': return a.title.localeCompare(b.title);
                default: return 0;
            }
        });

        return filtered;
    }

    render() {
        const filtered = this.getFilteredBooks();
        
        if (filtered.length === 0) {
            this.elements.grid.style.display = 'none';
            this.elements.emptyState.style.display = 'block';
            return;
        }

        this.elements.grid.style.display = 'grid';
        this.elements.emptyState.style.display = 'none';
        
        this.elements.grid.innerHTML = filtered.map(book => this.createBookCard(book)).join('');
        
        // Add event listeners to action buttons
        filtered.forEach(book => {
            const card = document.getElementById(`book-${book.id}`);
            if (card) {
                card.querySelector('.edit-btn').addEventListener('click', () => this.editBook(book.id));
                card.querySelector('.delete-btn').addEventListener('click', () => this.deleteBook(book.id));
            }
        });
    }

    createBookCard(book) {
        const statusLabels = {
            reading: 'Reading',
            completed: 'Completed',
            toread: 'To Read'
        };

        const coverHtml = book.cover 
            ? `<img src="${book.cover}" alt="${book.title}" class="book-cover" onerror="this.parentElement.innerHTML='<div class=\\'book-cover-placeholder\\'>${book.title}</div>'">`
            : `<div class="book-cover-placeholder">${book.title}</div>`;

        const ratingStars = book.rating > 0 ? '⭐'.repeat(book.rating) : 'Not rated';

        return `
            <div class="book-card" id="book-${book.id}">
                ${coverHtml}
                <div class="book-content">
                    <div class="book-header">
                        <div>
                            <div class="book-title">${this.escapeHtml(book.title)}</div>
                            <div class="book-author">by ${this.escapeHtml(book.author)}</div>
                        </div>
                    </div>
                    
                    <div class="book-meta">
                        ${book.genre ? `<span>📚 ${this.escapeHtml(book.genre)}</span>` : ''}
                        ${book.pages ? `<span>📄 ${book.pages} pages</span>` : ''}
                    </div>

                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.75rem;">
                        <span class="status-badge status-${book.status}">● ${statusLabels[book.status]}</span>
                        <span class="rating">${ratingStars}</span>
                    </div>

                    ${book.notes ? `<div class="book-notes">${this.escapeHtml(book.notes)}</div>` : ''}

                    <div class="book-actions">
                        <button class="action-btn edit-btn">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                            </svg>
                        </button>
                        <button class="action-btn delete">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <polyline points="3 6 5 6 21 6"></polyline>
                                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                            </svg>
                        </button>
                    </div>
                </div>
            </div>
        `;
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    openModal(book = null) {
        this.elements.modal.classList.add('active');
        document.body.style.overflow = 'hidden';
        
        if (book) {
            this.currentEditId = book.id;
            document.getElementById('modalTitle').textContent = 'Edit Book';
            document.getElementById('bookId').value = book.id;
            document.getElementById('title').value = book.title;
            document.getElementById('author').value = book.author;
            document.getElementById('genre').value = book.genre || '';
            document.getElementById('pages').value = book.pages || '';
            document.getElementById('status').value = book.status;
            document.getElementById('rating').value = book.rating;
            document.getElementById('cover').value = book.cover || '';
            document.getElementById('notes').value = book.notes || '';
        } else {
            this.currentEditId = null;
            document.getElementById('modalTitle').textContent = 'Add New Book';
            this.elements.form.reset();
            document.getElementById('bookId').value = '';
        }
    }

    closeModal() {
        this.elements.modal.classList.remove('active');
        document.body.style.overflow = '';
        this.elements.form.reset();
        this.currentEditId = null;
    }

    handleSubmit(e) {
        e.preventDefault();
        
        const bookData = {
            title: document.getElementById('title').value.trim(),
            author: document.getElementById('author').value.trim(),
            genre: document.getElementById('genre').value.trim(),
            pages: parseInt(document.getElementById('pages').value) || null,
            status: document.getElementById('status').value,
            rating: parseInt(document.getElementById('rating').value),
            cover: document.getElementById('cover').value.trim(),
            notes: document.getElementById('notes').value.trim(),
            updatedAt: Date.now()
        };

        if (this.currentEditId) {
            const index = this.books.findIndex(b => b.id === this.currentEditId);
            if (index !== -1) {
                this.books[index] = { ...this.books[index], ...bookData };
                this.showToast('Book updated successfully!', 'success');
            }
        } else {
            bookData.id = this.generateId();
            bookData.createdAt = Date.now();
            this.books.unshift(bookData);
            this.showToast('Book added to your library!', 'success');
        }

        this.saveToStorage();
        this.render();
        this.updateStats();
        this.closeModal();
    }

    editBook(id) {
        const book = this.books.find(b => b.id === id);
        if (book) this.openModal(book);
    }

    deleteBook(id) {
        if (confirm('Are you sure you want to delete this book?')) {
            this.books = this.books.filter(b => b.id !== id);
            this.saveToStorage();
            this.render();
            this.updateStats();
            this.showToast('Book deleted', 'success');
        }
    }

    updateStats() {
        const stats = {
            total: this.books.length,
            reading: this.books.filter(b => b.status === 'reading').length,
            completed: this.books.filter(b => b.status === 'completed').length,
            toread: this.books.filter(b => b.status === 'toread').length
        };

        // Animate numbers
        Object.keys(stats).forEach(key => {
            const element = this.elements.stats[key];
            const target = stats[key];
            const current = parseInt(element.textContent);
            
            if (current !== target) {
                element.style.transform = 'scale(1.2)';
                element.style.color = 'var(--primary)';
                setTimeout(() => {
                    element.textContent = target;
                    element.style.transform = 'scale(1)';
                    element.style.color = '';
                }, 200);
            }
        });
    }

    showToast(message, type = 'success') {
        const toast = this.elements.toast;
        toast.textContent = message;
        toast.className = `toast ${type} show`;
        
        setTimeout(() => {
            toast.classList.remove('show');
        }, 3000);
    }
}

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new BookManager();
});