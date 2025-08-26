document.addEventListener('DOMContentLoaded', () => {
    // Fetch the steps data from steps.json
    fetch('steps.json')
        .then(response => {
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            return response.json();
        })
        .then(stepsData => {
            const app = {
                state: {
                    currentStep: -1,
                    N: 15,
                    a: null,
                    gcd: null,
                    r: null,
                    factors: [],
                    // Load steps data from the fetched JSON
                    steps: stepsData
                },

                init() {
                    this.cacheDOM();
                    this.bindEvents();
                    this.renderInitialState();
                    this.initChart();
                    this.setupNavScroll();
                },

                cacheDOM() {
                    this.dom = {
                        startBtn: document.getElementById('start-btn'),
                        resetBtn: document.getElementById('reset-btn'),
                        stepsContainer: document.getElementById('steps-container'),
                        explanationBox: document.getElementById('explanation-box'),
                        bitsSlider: document.getElementById('bits-slider'),
                        bitsLabel: document.getElementById('bits-label'),
                        navLinks: document.querySelectorAll('.nav-link'),
                    };
                },

                bindEvents() {
                    this.dom.startBtn.addEventListener('click', () => this.start());
                    this.dom.resetBtn.addEventListener('click', () => this.reset());
                    this.dom.bitsSlider.addEventListener('input', (e) => this.updateChart(e.target.value));
                },

                start() {
                    if (this.state.currentStep === -1) {
                        this.state.currentStep = 0;
                        this.dom.startBtn.textContent = 'Next Step';
                        this.dom.startBtn.classList.remove('btn-primary');
                        this.dom.startBtn.classList.add('btn-secondary');
                    } else if (this.state.currentStep < this.state.steps.length - 1) {
                        this.state.currentStep++;
                    }
                    
                    if (this.state.currentStep >= this.state.steps.length - 1) {
                        this.dom.startBtn.disabled = true;
                        this.dom.startBtn.textContent = 'Completed';
                    }
                    this.render();
                },

                reset() {
                    this.state.currentStep = -1;
                    this.dom.startBtn.textContent = 'Start';
                    this.dom.startBtn.disabled = false;
                    this.dom.startBtn.classList.add('btn-primary');
                    this.dom.startBtn.classList.remove('btn-secondary');
                    this.renderInitialState();
                },

                renderInitialState() {
                    this.dom.stepsContainer.innerHTML = '';
                    this.state.steps.forEach(step => {
                        const card = document.createElement('div');
                        card.id = `step-${step.id}`;
                        card.className = 'step-card border-2 p-4 rounded-lg text-center';
                        card.innerHTML = `<h3 class="font-bold">${step.title}</h3>`;
                        this.dom.stepsContainer.appendChild(card);
                    });
                    this.dom.explanationBox.innerHTML = `<p class="text-zinc-600 text-center">Click "Start" to begin the factorization process.</p>`;
                },

                render() {
                    this.state.steps.forEach((step, index) => {
                        const card = document.getElementById(`step-${step.id}`);
                        card.classList.remove('active', 'completed');
                        if (index < this.state.currentStep) {
                            card.classList.add('completed');
                        } else if (index === this.state.currentStep) {
                            card.classList.add('active');
                        }
                    });

                    const currentStepData = this.state.steps[this.state.currentStep];
                    // FIX: Directly use the explanation string from JSON
                    this.dom.explanationBox.innerHTML = currentStepData.explanation;
                },

                initChart() {
                    const ctx = document.getElementById('efficiencyChart').getContext('2d');
                    this.chart = new Chart(ctx, {
                        type: 'line',
                        data: {
                            labels: [],
                            datasets: [
                                {
                                    label: 'Classical Algorithm (Sub-exponential)',
                                    data: [],
                                    borderColor: '#a8a29e', // stone-400
                                    backgroundColor: '#a8a29e20',
                                    tension: 0.1,
                                    fill: true,
                                },
                                {
                                    label: 'Shor\'s Algorithm (Polynomial)',
                                    data: [],
                                    borderColor: '#14b8a6', // teal-500
                                    backgroundColor: '#14b8a620',
                                    tension: 0.1,
                                    fill: true,
                                }
                            ]
                        },
                        options: {
                            responsive: true,
                            maintainAspectRatio: false,
                            scales: {
                                y: {
                                    type: 'logarithmic',
                                    title: {
                                        display: true,
                                        text: 'Computational Steps (Log Scale)'
                                    }
                                },
                                x: {
                                    title: {
                                        display: true,
                                        text: 'Problem Size (Number of Bits)'
                                    }
                                }
                            },
                            plugins: {
                                tooltip: {
                                    callbacks: {
                                        label: function(context) {
                                            let label = context.dataset.label || '';
                                            if (label) {
                                                label += ': ';
                                            }
                                            if (context.parsed.y !== null) {
                                                label += context.parsed.y.toExponential(2);
                                            }
                                            return label;
                                        }
                                    }
                                }
                            }
                        }
                    });
                    this.updateChart(512);
                },

                updateChart(maxBits) {
                    this.dom.bitsLabel.textContent = maxBits;
                    const labels = [];
                    const classicalData = [];
                    const shorsData = [];
                    
                    for (let n = 10; n <= maxBits; n += Math.max(1, Math.floor(maxBits / 50))) {
                        labels.push(n);
                        
                        const logN = Math.log(Math.pow(2, n));
                        const logLogN = Math.log(logN);
                        
                        const classical = Math.exp(1.9 * Math.pow(logN, 1/3) * Math.pow(logLogN, 2/3));
                        classicalData.push(classical);
                        
                        const shors = Math.pow(n, 3);
                        shorsData.push(shors);
                    }

                    this.chart.data.labels = labels;
                    this.chart.data.datasets[0].data = classicalData;
                    this.chart.data.datasets[1].data = shorsData;
                    this.chart.update();
                },

                setupNavScroll() {
                    this.dom.navLinks.forEach(link => {
                        link.addEventListener('click', (e) => {
                            e.preventDefault();
                            const targetId = e.currentTarget.getAttribute('href');
                            const targetElement = document.querySelector(targetId);
                            if (targetElement) {
                                window.scrollTo({
                                    top: targetElement.offsetTop - 80, // Offset for sticky header
                                    behavior: 'smooth'
                                });
                            }
                        });
                    });
                }
            };

            // Initialize the app after fetching data
            app.init();
        })
        .catch(error => {
            console.error('Failed to load Shor\'s Algorithm steps:', error);
            // Optionally, display a user-friendly error message on the page
            document.getElementById('explanation-box').innerHTML = `<p class="text-red-500 text-center">Error loading interactive steps. Please try again later.</p>`;
        });
});
