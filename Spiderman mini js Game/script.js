// Game State
        let gameActive = false;
        let score = 0;
        let highScore = localStorage.getItem('spidermanHighScore') || 0;
        let wave = 1;
        let combo = 0;
        let comboTimer = null;
        let health = 100;
        let enemies = [];
        let powerups = [];
        let webShots = [];
        let enemySpawnTimer = null;
        let powerupSpawnTimer = null;
        let waveEnemiesDefeated = 0;
        let enemiesPerWave = 5;
        let abilityCharge = 0;
        let bombCount = 0;
        let speedBoostActive = false;
        let lockedEnemy = null;
        let isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

        const spiderman = document.getElementById('spiderman');
        const gameContainer = document.getElementById('gameContainer');
        const laserSight = document.getElementById('laserSight');
        const targetReticle = document.getElementById('targetReticle');
        const mobileAbilityBtn = document.getElementById('mobileAbilityBtn');
        const bombCountEl = document.getElementById('bombCount');
        let touchX = window.innerWidth / 2;
        let touchY = window.innerHeight / 2;

        document.getElementById('displayHighScore').textContent = highScore;

        const comicWords = ['THWIP!', 'POW!', 'BAM!', 'WHAM!', 'KAPOW!', 'BOOM!', 'ZAP!', 'LOCKED!'];
        const powerupTypes = [
            { emoji: '❤️', name: 'health' },
            { emoji: '⭐', name: 'points' },
            { emoji: '⚡', name: 'speed' },
            { emoji: '💣', name: 'bomb' }
        ];

        // Generate buildings
        function generateBuildings() {
            const buildings = document.getElementById('buildings');
            buildings.innerHTML = '';
            const buildingCount = Math.floor(window.innerWidth / (isMobile ? 80 : 100));
            
            for (let i = 0; i < buildingCount; i++) {
                const building = document.createElement('div');
                building.className = 'building';
                const height = Math.random() * 100 + 80;
                building.style.height = height + 'px';
                building.style.width = Math.random() * 30 + 40 + 'px';
                buildings.appendChild(building);
            }
        }

        generateBuildings();
        window.addEventListener('resize', generateBuildings);

        // Find nearest enemy for auto-aim
        function findNearestEnemy(targetX, targetY) {
            let nearest = null;
            let minDist = Infinity;
            const AUTO_AIM_RANGE = isMobile ? 180 : 150; // Larger auto-aim range
            
            enemies.forEach(enemy => {
                const dx = enemy.x - targetX;
                const dy = enemy.y - targetY;
                const dist = Math.sqrt(dx * dx + dy * dy);
                
                if (dist < minDist && dist < AUTO_AIM_RANGE) {
                    minDist = dist;
                    nearest = enemy;
                }
            });
            
            return nearest;
        }

        // Update targeting laser with auto-aim
        function updateLaser() {
            if (!gameActive) return;
            
            const spideyRect = spiderman.getBoundingClientRect();
            const spideyX = spideyRect.left + spideyRect.width / 2;
            const spideyY = spideyRect.top + spideyRect.height / 2;
            
            // Check for nearest enemy for auto-aim
            const nearestEnemy = findNearestEnemy(touchX, touchY);
            
            // Clear previous lock
            enemies.forEach(e => e.element.classList.remove('locked'));
            
            let finalTargetX = touchX;
            let finalTargetY = touchY;
            lockedEnemy = null;
            
            if (nearestEnemy) {
                finalTargetX = nearestEnemy.x;
                finalTargetY = nearestEnemy.y;
                lockedEnemy = nearestEnemy;
                nearestEnemy.element.classList.add('locked');
                laserSight.classList.add('locked');
                targetReticle.classList.add('locked');
            } else {
                laserSight.classList.remove('locked');
                targetReticle.classList.remove('locked');
            }
            
            const dx = finalTargetX - spideyX;
            const dy = finalTargetY - spideyY;
            const length = Math.sqrt(dx * dx + dy * dy);
            const angle = Math.atan2(dy, dx) * 180 / Math.PI;
            
            laserSight.style.left = spideyX + 'px';
            laserSight.style.top = spideyY + 'px';
            laserSight.style.height = length + 'px';
            laserSight.style.transform = `rotate(${angle + 90}deg)`;
            
            targetReticle.style.left = finalTargetX + 'px';
            targetReticle.style.top = finalTargetY + 'px';
        }

        // Touch/Mouse handling
        function handleMove(e) {
            if (!gameActive) return;
            
            if (e.type.includes('touch')) {
                if (e.touches.length > 0) {
                    touchX = e.touches[0].clientX;
                    touchY = e.touches[0].clientY;
                }
            } else {
                touchX = e.clientX;
                touchY = e.clientY;
            }
            
            updateLaser();
            
            // Smooth Spider-Man follow
            const spideyX = parseFloat(spiderman.style.left) || window.innerWidth / 2;
            const spideyY = parseFloat(spiderman.style.top) || window.innerHeight / 2;
            
            const followSpeed = speedBoostActive ? 0.15 : 0.1;
            const newX = spideyX + (touchX - spideyX) * followSpeed;
            const newY = spideyY + (touchY - spideyY) * followSpeed;
            
            const maxY = window.innerHeight - (isMobile ? 150 : 200);
            spiderman.style.left = Math.max(50, Math.min(window.innerWidth - 50, newX)) + 'px';
            spiderman.style.top = Math.max(50, Math.min(maxY, newY)) + 'px';
        }

        function handleShoot(e) {
            if (!gameActive) return;
            if (e.target.closest('.game-screen') || e.target.closest('.game-button') || e.target.closest('.mobile-ability-btn')) return;
            
            let shootX, shootY;
            
            if (e.type.includes('touch')) {
                if (e.changedTouches.length > 0) {
                    shootX = e.changedTouches[0].clientX;
                    shootY = e.changedTouches[0].clientY;
                }
            } else {
                shootX = e.clientX;
                shootY = e.clientY;
            }
            
            if (shootX !== undefined && shootY !== undefined) {
                // Use locked enemy position if available
                if (lockedEnemy) {
                    shootWeb(lockedEnemy.x, lockedEnemy.y, true);
                } else {
                    shootWeb(shootX, shootY, false);
                }
            }
        }

        // Event listeners for touch and mouse
        document.addEventListener('touchmove', handleMove, { passive: true });
        document.addEventListener('mousemove', handleMove);
        document.addEventListener('touchend', handleShoot);
        document.addEventListener('click', handleShoot);

        // Prevent default touch behaviors
        document.addEventListener('touchstart', (e) => {
            if (gameActive && !e.target.closest('.game-screen') && !e.target.closest('.game-button')) {
                e.preventDefault();
            }
        }, { passive: false });

        // Shoot web with enhanced speed and tracking
        function shootWeb(targetX, targetY, isLocked) {
            const spideyRect = spiderman.getBoundingClientRect();
            const spideyX = spideyRect.left + spideyRect.width / 2;
            const spideyY = spideyRect.top + spideyRect.height / 2;
            
            // Shooting animation
            spiderman.classList.add('shooting');
            setTimeout(() => spiderman.classList.remove('shooting'), 200);
            
            const webShot = document.createElement('div');
            webShot.className = 'web-shot';
            webShot.innerHTML = '<div class="web-blob"></div>';
            webShot.style.left = spideyX + 'px';
            webShot.style.top = spideyY + 'px';
            gameContainer.appendChild(webShot);
            
            const dx = targetX - spideyX;
            const dy = targetY - spideyY;
            const distance = Math.sqrt(dx * dx + dy * dy);
            const speed = isMobile ? 30 : 35; // FASTER projectiles
            const vx = (dx / distance) * speed;
            const vy = (dy / distance) * speed;
            
            const shotData = {
                element: webShot,
                x: spideyX,
                y: spideyY,
                vx: vx,
                vy: vy,
                isLocked: isLocked
            };
            
            webShots.push(shotData);
            
            const word = isLocked ? 'LOCKED!' : comicWords[Math.floor(Math.random() * comicWords.length)];
            showComicText(word, spideyX - 30, spideyY - 40);
        }

        // Handle ability button
        function handleAbilityButton(e) {
            e.preventDefault();
            e.stopPropagation();
            if (gameActive && bombCount > 0) {
                useWebBomb();
            }
        }

        // Special ability - Web Bomb (now uses bomb count)
        function useWebBomb() {
            if (bombCount <= 0) return;
            
            bombCount--;
            updateBombCount();
            
            const spideyRect = spiderman.getBoundingClientRect();
            const spideyX = spideyRect.left + spideyRect.width / 2;
            const spideyY = spideyRect.top + spideyRect.height / 2;
            
            const bomb = document.createElement('div');
            bomb.className = 'web-bomb';
            bomb.style.left = spideyX + 'px';
            bomb.style.top = spideyY + 'px';
            gameContainer.appendChild(bomb);
            
            setTimeout(() => bomb.remove(), 900);
            
            showComicText('WEB BOMB!', spideyX - 80, spideyY - 100);
            
            // Destroy ALL enemies on screen
            const destroyedEnemies = [...enemies];
            destroyedEnemies.forEach((enemy, index) => {
                setTimeout(() => {
                    if (enemy.element.parentElement) {
                        createExplosion(enemy.x, enemy.y, '#00ff00');
                        enemy.element.remove();
                        
                        const points = enemy.isBoss ? 50 : 15;
                        score += points * (combo + 1);
                        combo++;
                        waveEnemiesDefeated++;
                        
                        showComicText('+' + (points * (combo + 1)), enemy.x, enemy.y - 30);
                    }
                }, index * 50);
            });
            
            enemies = [];
            updateHUD();
            
            if (waveEnemiesDefeated >= enemiesPerWave) {
                nextWave();
            }
        }

        // Update bomb count display
        function updateBombCount() {
            bombCountEl.textContent = bombCount;
            if (bombCount > 0) {
                mobileAbilityBtn.classList.add('ready');
            } else {
                mobileAbilityBtn.classList.remove('ready');
            }
        }

        // Spawn enemy
        function spawnEnemy() {
            if (!gameActive) return;
            
            const enemy = document.createElement('div');
            enemy.className = 'enemy';
            
            const isBoss = Math.random() > 0.85;
            const isGoblin = Math.random() > 0.5;
            
            if (isBoss) {
                enemy.classList.add('boss');
            }
            
            enemy.innerHTML = `
                <div class="villain-body ${isGoblin ? 'goblin' : ''}">
                    <div class="villain-head">
                        <div class="villain-eyes">
                            <div class="villain-eye"></div>
                            <div class="villain-eye"></div>
                        </div>
                    </div>
                    <div class="villain-body-torso"></div>
                </div>
            `;
            
            const side = Math.random() > 0.5 ? 'left' : 'right';
            const x = side === 'left' ? -80 : window.innerWidth + 80;
            const y = Math.random() * (window.innerHeight - 300) + 80;
            
            enemy.style.left = x + 'px';
            enemy.style.top = y + 'px';
            gameContainer.appendChild(enemy);
            
            const enemyData = {
                element: enemy,
                x: x,
                y: y,
                health: isBoss ? 3 : 1,
                speed: (1 + (wave * 0.15)) * (isBoss ? 0.7 : 1) * (isMobile ? 0.8 : 1),
                direction: side === 'left' ? 1 : -1,
                isBoss: isBoss
            };
            
            enemies.push(enemyData);
        }

        // Spawn power-up
        function spawnPowerup() {
            if (!gameActive) return;
            if (powerups.length >= 2) return;
            
            const powerup = document.createElement('div');
            powerup.className = 'powerup';
            
            const type = powerupTypes[Math.floor(Math.random() * powerupTypes.length)];
            
            powerup.innerHTML = `<div class="powerup-icon">${type.emoji}</div>`;
            
            const x = Math.random() * (window.innerWidth - 100) + 50;
            const y = Math.random() * (window.innerHeight - 350) + 100;
            
            powerup.style.left = x + 'px';
            powerup.style.top = y + 'px';
            powerup.dataset.type = type.name;
            
            gameContainer.appendChild(powerup);
            
            powerups.push({
                element: powerup,
                x: x,
                y: y,
                type: type.name
            });
            
            setTimeout(() => {
                const index = powerups.findIndex(p => p.element === powerup);
                if (index !== -1) {
                    powerup.remove();
                    powerups.splice(index, 1);
                }
            }, 15000);
        }

        // Show comic text
        function showComicText(text, x, y) {
            const textEl = document.createElement('div');
            textEl.className = 'comic-text';
            textEl.textContent = text;
            textEl.style.left = x + 'px';
            textEl.style.top = y + 'px';
            
            const colors = ['#ffd700', '#ff6b6b', '#00ff00', '#00bfff'];
            if (text.includes('+') || text.includes('COMBO') || text.includes('LOCKED')) {
                textEl.style.color = colors[Math.floor(Math.random() * colors.length)];
            }
            
            gameContainer.appendChild(textEl);
            
            setTimeout(() => textEl.remove(), 1000);
        }

        // Create particle explosion
        function createExplosion(x, y, color) {
            const particleCount = isMobile ? 12 : 18;
            for (let i = 0; i < particleCount; i++) {
                const particle = document.createElement('div');
                particle.className = 'particle';
                particle.style.background = color;
                particle.style.left = x + 'px';
                particle.style.top = y + 'px';
                gameContainer.appendChild(particle);
                
                const angle = (Math.PI * 2 * i) / particleCount;
                const speed = Math.random() * 7 + 5;
                const vx = Math.cos(angle) * speed;
                const vy = Math.sin(angle) * speed;
                
                let px = x, py = y, opacity = 1, scale = 1;
                
                const animate = () => {
                    px += vx;
                    py += vy;
                    opacity -= 0.022;
                    scale -= 0.018;
                    
                    particle.style.left = px + 'px';
                    particle.style.top = py + 'px';
                    particle.style.opacity = opacity;
                    particle.style.transform = `scale(${scale})`;
                    
                    if (opacity > 0) {
                        requestAnimationFrame(animate);
                    } else {
                        particle.remove();
                    }
                };
                
                requestAnimationFrame(animate);
            }
        }

        // Update game
        function updateGame() {
            if (!gameActive) return;
            
            const spideyRect = spiderman.getBoundingClientRect();
            const spideyX = spideyRect.left + spideyRect.width / 2;
            const spideyY = spideyRect.top + spideyRect.height / 2;
            
            // Update web shots with LARGER hit detection
            for (let i = webShots.length - 1; i >= 0; i--) {
                const shot = webShots[i];
                shot.x += shot.vx;
                shot.y += shot.vy;
                shot.element.style.left = shot.x + 'px';
                shot.element.style.top = shot.y + 'px';
                
                // Web trail effect (less frequent on mobile)
                if (Math.random() > (isMobile ? 0.9 : 0.8)) {
                    const trail = document.createElement('div');
                    trail.className = 'web-trail';
                    trail.style.left = shot.x + 'px';
                    trail.style.top = shot.y + 'px';
                    trail.style.transform = `rotate(${Math.atan2(shot.vy, shot.vx) * 180 / Math.PI + 90}deg)`;
                    gameContainer.appendChild(trail);
                    
                    setTimeout(() => trail.remove(), 300);
                }
                
                // Remove if off screen
                if (shot.x < -50 || shot.x > window.innerWidth + 50 || 
                    shot.y < -50 || shot.y > window.innerHeight + 50) {
                    shot.element.remove();
                    webShots.splice(i, 1);
                    continue;
                }
                
                // Check collision with enemies - LARGER hit radius
                for (let j = enemies.length - 1; j >= 0; j--) {
                    const enemy = enemies[j];
                    const dx = shot.x - enemy.x;
                    const dy = shot.y - enemy.y;
                    const distance = Math.sqrt(dx * dx + dy * dy);
                    
                    // MUCH LARGER hit radius for easier targeting
                    const hitRadius = shot.isLocked ? 80 : (isMobile ? 70 : 60);
                    
                    if (distance < hitRadius) {
                        enemy.health--;
                        shot.element.remove();
                        webShots.splice(i, 1);
                        
                        enemy.element.classList.add('hit');
                        setTimeout(() => enemy.element.classList.remove('hit'), 200);
                        
                        if (enemy.health <= 0) {
                            const explosionColor = enemy.isBoss ? '#ff0000' : '#ff6b6b';
                            createExplosion(enemy.x, enemy.y, explosionColor);
                            enemy.element.remove();
                            enemies.splice(j, 1);
                            
                            combo++;
                            const basePoints = enemy.isBoss ? 50 : 10;
                            const points = basePoints * combo;
                            score += points;
                            waveEnemiesDefeated++;
                            
                            abilityCharge = Math.min(100, abilityCharge + (enemy.isBoss ? 30 : 10));
                            
                            updateHUD();
                            
                            const hitText = enemy.isBoss ? 'BOSS DOWN!' : ['BAM!', 'POW!', 'WHAM!'][Math.floor(Math.random() * 3)];
                            showComicText(hitText, enemy.x, enemy.y - 20);
                            showComicText('+' + points, enemy.x, enemy.y + 10);
                            
                            if (combo % 5 === 0 && combo > 0) {
                                showComicText('COMBO x' + combo + '!', spideyX, spideyY - 60);
                            }
                            
                            clearTimeout(comboTimer);
                            comboTimer = setTimeout(() => {
                                combo = 0;
                                updateHUD();
                            }, 3000);
                            
                            if (waveEnemiesDefeated >= enemiesPerWave) {
                                nextWave();
                            }
                        }
                        break;
                    }
                }
            }
            
            // Update enemies
            for (let i = enemies.length - 1; i >= 0; i--) {
                const enemy = enemies[i];
                enemy.x += enemy.speed * enemy.direction;
                enemy.element.style.left = enemy.x + 'px';
                
                // Check collision with Spider-Man
                const dx = enemy.x - spideyX;
                const dy = enemy.y - spideyY;
                const distance = Math.sqrt(dx * dx + dy * dy);
                
                const collisionRadius = isMobile ? 60 : 55;
                
                if (distance < collisionRadius) {
                    const damage = enemy.isBoss ? 20 : 10;
                    takeDamage(damage);
                    createExplosion(enemy.x, enemy.y, '#ff0000');
                    enemy.element.remove();
                    enemies.splice(i, 1);
                    showComicText('OUCH!', spideyX, spideyY - 50);
                    combo = 0;
                    updateHUD();
                    continue;
                }
                
                // Remove if off screen
                if ((enemy.direction === 1 && enemy.x > window.innerWidth + 100) ||
                    (enemy.direction === -1 && enemy.x < -100)) {
                    enemy.element.remove();
                    enemies.splice(i, 1);
                    takeDamage(5);
                    combo = 0;
                    updateHUD();
                }
            }
            
            // Check powerup collection
            for (let i = powerups.length - 1; i >= 0; i--) {
                const powerup = powerups[i];
                const dx = powerup.x - spideyX;
                const dy = powerup.y - spideyY;
                const distance = Math.sqrt(dx * dx + dy * dy);
                
                const collectRadius = isMobile ? 70 : 60;
                
                if (distance < collectRadius) {
                    collectPowerup(powerup);
                    powerup.element.remove();
                    powerups.splice(i, 1);
                }
            }
            
            requestAnimationFrame(updateGame);
        }

        // Collect powerup
        function collectPowerup(powerup) {
            switch(powerup.type) {
                case 'health':
                    health = Math.min(100, health + 25);
                    showComicText('+25 HP', powerup.x, powerup.y);
                    break;
                case 'points':
                    score += 100;
                    showComicText('+100', powerup.x, powerup.y);
                    break;
                case 'speed':
                    speedBoostActive = true;
                    showComicText('SPEED BOOST!', powerup.x, powerup.y);
                    setTimeout(() => speedBoostActive = false, 5000);
                    break;
                case 'bomb':
                    bombCount++;
                    updateBombCount();
                    showComicText('WEB BOMB +1!', powerup.x, powerup.y);
                    break;
            }
            createExplosion(powerup.x, powerup.y, '#ffd700');
            updateHUD();
        }

        // Take damage
        function takeDamage(amount) {
            health = Math.max(0, health - amount);
            updateHUD();
            
            spiderman.style.opacity = '0.4';
            setTimeout(() => spiderman.style.opacity = '1', 150);
            
            if (health <= 0) {
                gameOver();
            }
        }

        // Next wave
        function nextWave() {
            wave++;
            waveEnemiesDefeated = 0;
            enemiesPerWave += 3;
            
            enemies.forEach(e => e.element.remove());
            enemies = [];
            
            const waveEl = document.createElement('div');
            waveEl.className = 'wave-indicator';
            waveEl.textContent = `WAVE ${wave}!`;
            gameContainer.appendChild(waveEl);
            
            setTimeout(() => waveEl.remove(), 2500);
            
            score += wave * 50;
            health = Math.min(100, health + 15);
            
            // Give bomb reward every 3 waves
            if (wave % 3 === 0) {
                bombCount++;
                updateBombCount();
                showComicText('BOMB REWARD!', window.innerWidth / 2, window.innerHeight / 2);
            }
            
            updateHUD();
        }

        // Update HUD
        function updateHUD() {
            document.getElementById('score').textContent = score;
            document.getElementById('wave').textContent = wave;
            document.getElementById('combo').textContent = combo;
            document.getElementById('healthFill').style.width = health + '%';
            document.getElementById('healthText').textContent = health;
            
            const abilityFill = document.getElementById('abilityFill');
            abilityFill.style.width = abilityCharge + '%';
            
            if (abilityCharge >= 100) {
                abilityFill.classList.add('ability-ready');
            } else {
                abilityFill.classList.remove('ability-ready');
            }
        }

        // Start game
        function startGame() {
            document.getElementById('startScreen').classList.add('hidden');
            document.getElementById('gameOverScreen').classList.add('hidden');
            
            gameActive = true;
            score = 0;
            wave = 1;
            combo = 0;
            health = 100;
            waveEnemiesDefeated = 0;
            enemiesPerWave = 5;
            abilityCharge = 0;
            bombCount = 2; // Start with 2 bombs
            speedBoostActive = false;
            lockedEnemy = null;
            
            enemies.forEach(e => e.element.remove());
            powerups.forEach(p => p.element.remove());
            webShots.forEach(w => w.element.remove());
            
            enemies = [];
            powerups = [];
            webShots = [];
            
            spiderman.style.left = window.innerWidth / 2 + 'px';
            spiderman.style.top = window.innerHeight / 2 + 'px';
            
            updateHUD();
            updateBombCount();
            updateGame();
            
            const spawnInterval = isMobile ? 2200 : 1800;
            enemySpawnTimer = setInterval(() => {
                const maxEnemies = isMobile ? 8 : 10;
                if (enemies.length < maxEnemies) {
                    spawnEnemy();
                }
            }, spawnInterval);
            
            powerupSpawnTimer = setInterval(() => {
                if (powerups.length < 2) {
                    spawnPowerup();
                }
            }, 7000);
        }

        // Game over
        function gameOver() {
            gameActive = false;
            clearInterval(enemySpawnTimer);
            clearInterval(powerupSpawnTimer);
            
            if (score > highScore) {
                highScore = score;
                localStorage.setItem('spidermanHighScore', highScore);
                showComicText('NEW HIGH SCORE!', window.innerWidth / 2, window.innerHeight / 2 - 100);
            }
            
            document.getElementById('finalScore').textContent = `Score: ${score}`;
            document.getElementById('displayHighScore').textContent = highScore;
            document.getElementById('gameOverScreen').classList.remove('hidden');
        }