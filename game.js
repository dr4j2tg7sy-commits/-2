function createPixelTexture(scene, key, data, colorMap) {
    const pSize = 4;
    const g = scene.make.graphics();
    let maxLen = 0;
    data.forEach(row => {
        if (row.length > maxLen) {
            maxLen = row.length;
        }
    });
    const texWidth = maxLen * pSize;
    const texHeight = data.length * pSize;
    data.forEach((row, y) => {
        [...row].forEach((char, x) => {
            if (char !== ' ' && colorMap[char]) {
                g.fillStyle(colorMap[char]);
                g.fillRect(x * pSize, y * pSize, pSize, pSize);
            }
        });
    });
    g.generateTexture(key, texWidth, texHeight);
}
class MainMenu extends Phaser.Scene {
    constructor() {
        super('MainMenu');
    }
    create() {
        const { width, height } = this.scale;
        const loginUI = document.getElementById('login-ui');
        if (loginUI) {
            loginUI.style.display = 'block';
        }
        this.stars = [];
        for (let i = 0; i < 200; i++) {
            this.stars.push(
                this.add.circle(
                    Phaser.Math.Between(0, width),
                    Phaser.Math.Between(0, height),
                    Phaser.Math.Between(1, 2),
                    0xffffff,
                    0.5
                )
            );
        }
        const startBtn = document.getElementById('start-btn');
        if (startBtn) {
            startBtn.onclick = () => {
                const input = document.getElementById('nickname-input');
                let name = input ? input.value.trim() : "PILOT";
                if (!name) {
                    name = "PILOT";
                }
                if (loginUI) {
                    loginUI.style.display = 'none';
                }
                this.scene.start('GameScene', { nickname: name });
            };
        }
        const recordsBtn = document.getElementById('records-btn');
        if (recordsBtn) {
            recordsBtn.onclick = () => {
                if (loginUI) {
                    loginUI.style.display = 'none';
                }
                this.scene.start('HighScores');
            };
        }
    }
    update() {
        for (let s of this.stars) {
            s.y += (s.radius === 2) ? 2 : 1;
            if (s.y > this.scale.height) {
                s.y = 0;
            }
        }
    }
}
class HighScores extends Phaser.Scene {
    constructor() {
        super('HighScores');
    }
    create() {
        const { width, height } = this.scale;
        this.add.text(width / 2, 80, 'TOP COMMANDERS', {
            fontSize: '42px',
            fill: '#00f2ff',
            fontFamily: 'Orbitron, Courier, monospace',
            fontWeight: 'bold'
        }).setOrigin(0.5);
        let scores = JSON.parse(localStorage.getItem('spaceShooterScores')) || [];
        scores.forEach((entry, index) => {
            this.add.text(width / 2, 180 + (index * 55), `${index + 1}. ${entry.name.toUpperCase()} >> ${entry.score} PTS`, {
                fontSize: '24px',
                fill: '#fff',
                fontFamily: 'Orbitron, Courier, monospace'
            }).setOrigin(0.5);
        });
        let back = this.add.text(width / 2, height - 80, '[ BACK ]', {
            fontSize: '24px',
            fill: '#00f2ff',
            fontFamily: 'Orbitron, Courier, monospace'
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });
        back.on('pointerdown', () => {
            this.scene.start('MainMenu');
        });
    }
}
class GameScene extends Phaser.Scene {
    constructor() {
        super('GameScene');
    }
    init(data) {
        this.nickname = data.nickname;
        this.nextFire = 0;
        this.autoFireEnabled = false;
        this.isInvulnerable = false;
    }
    create() {
        const { width, height } = this.scale;
        this.score = 0;
        this.level = 1;
        this.lives = 3;
        this.powerUpActive = false;
        this.bossActive = false;
        this.bossHP = 60;
        this.gameOver = false;
        this.physics.world.setBounds(0, 0, width, height);
        this.gameStars = [];
        for (let i = 0; i < 150; i++) {
            this.gameStars.push(
                this.add.circle(Phaser.Math.Between(0, width), Phaser.Math.Between(0, height), Phaser.Math.Between(1, 2), 0xffffff, 0.4)
            );
        }
        createPixelTexture(this, 'player', [
            "      W      ",
            "     WWW     ",
            "     WCW     ",
            "    WWCWW    ",
            "    WRRRW    ",
            "   WWRRRWW   ",
            "  WWWWWWWWW  ",
            " WWWWWWWWWWW ",
            "WWWWWWWWWWWWW",
            "WW WWRRWW WW ",
            "PP  FFWFF   PP",
            "    FF FF    ",
            "    FF FF    "
        ], { 'W': 0xdddddd, 'C': 0x00f2ff, 'R': 0xff3333, 'F': 0xffaa00, 'P': 0x888888 });
        createPixelTexture(this, 'redMob', [
            "            ",
            "    RRRR    ",
            "  RRRRRRRR  ",
            " RRRRRRRRRR ",
            "RRWWRRRRWWRR",
            "RRWWRRRRWWRR",
            "RRRRRRRRRRRR",
            " RRRRRRRRRR ",
            "  RRRRRRRR  ",
            " RR  RR  RR ",
            "RR        RR",
            "            "
        ], { 'R': 0xff3333, 'W': 0xffffff });
        createPixelTexture(this, 'pinkMob', [
            "            ",
            "    PPPP    ",
            "  PPPPPPPP  ",
            " PPPPWWPPPP ",
            "PPWWWWWWWWPP",
            "PPWWWWWWWWPP",
            "PPPPPPPPPPPP",
            " PPPPPPPPPP ",
            "  PPPPPPPP  ",
            "  P P  P P  ",
            "  P      P  ",
            "            "
        ], { 'P': 0xff33ff, 'W': 0xffffff });
        createPixelTexture(this, 'megaBoss', [
            "  BB            BB  ",
            "  BBBB        BBBB  ",
            "   BBBB      BBBB   ",
            "    BBBBBBBBBBBB    ",
            "   BBBBBBBBBBBBBB   ",
            "  BBBBBBBBBBBBBBBB  ",
            " BBBBRRRRBBBRRRRBBB ",
            "BBBBRRRRRRRRRRRRBBBB",
            "BBBBBBBBBBBBBBBBBBBB",
            " BBBBRRRRBBBRRRRBBB ",
            "  BBBRRRRRRRRRRBBB  ",
            "   BBBBBBBBBBBBBB   ",
            "    BBBBBBBBBBBB    ",
            "    B  BBBBBB  B    ",
            "   BB  B    B  BB   ",
            "   B   B    B   B   ",
            "  BB   B    B   BB  ",
            "  B    B    B    B  ",
            "  B              B  ",
            "                    "
        ], { 'B': 0x4a0000, 'R': 0xff1111 });
        createPixelTexture(this, 'star', [
            "   Y   ",
            "  YYY  ",
            "YYYYYYY",
            " YYYYY ",
            "  YYY  ",
            " YY YY ",
            " Y   Y "
        ], { 'Y': 0xffea00 });
        const tmpG = this.make.graphics();
        tmpG.clear().fillStyle(0x00ff00).fillTriangle(12, 0, 0, 12, 24, 12).fillTriangle(12, 24, 0, 12, 24, 12).generateTexture('powerup', 24, 24);
        tmpG.clear().fillStyle(0xffffff).fillRect(0, 4, 24, 20);
        tmpG.fillStyle(0xff0000).fillRect(10, 8, 4, 12).fillRect(6, 12, 12, 4).generateTexture('heal', 24, 24);
        tmpG.clear().fillStyle(0xffffff).fillCircle(4, 4, 4).generateTexture('bullet', 8, 8);
        tmpG.clear().fillStyle(0xffffff).fillRect(0, 0, 3, 3).generateTexture('spark', 3, 3);
        
        // Адаптивный масштаб игрока под дисплей телефона
        const playerScale = (width < 600) ? 0.9 : 1.1;
        this.player = this.physics.add.sprite(width / 2, height - 120, 'player').setCollideWorldBounds(true).setScale(playerScale);
        
        this.stars = this.physics.add.group();
        this.bombs = this.physics.add.group();
        this.bullets = this.physics.add.group();
        this.enemyBullets = this.physics.add.group();
        this.powerups = this.physics.add.group();
        this.heals = this.physics.add.group();
        this.ufos = this.physics.add.group();
        this.particles = this.add.particles(0, 0, 'spark', {
            lifespan: 400,
            speed: { min: 70, max: 170 },
            scale: { start: 1.5, end: 0 },
            emitting: false
        });
        this.spawnStars();
        this.scoreText = this.add.text(40, 40, '', {
            fontSize: '20px',
            fill: '#00f2ff',
            fontFamily: 'Orbitron, Courier, monospace',
            fontWeight: 'bold'
        });
        this.livesText = this.add.text(width - 160, 40, '', {
            fontSize: '20px',
            fill: '#ff3333',
            fontFamily: 'Orbitron, Courier, monospace'
        });
        this.btnBg = this.add.graphics();
        this.autoFireText = this.add.text(width - 80, height - 80, "АВТО\nОГОНЬ", {
            fontSize: '13px',
            fill: '#ff3333',
            fontFamily: 'Orbitron, Courier, monospace',
            fontWeight: 'bold',
            align: 'center',
            lineSpacing: 2
        }).setOrigin(0.5).setDepth(101);
        this.drawRoundButtonUI('#ff3333', 0x110000);
        this.btnBg.setInteractive(new Phaser.Geom.Circle(width - 80, height - 80, 48), Phaser.Geom.Circle.Contains);
        this.btnBg.on('pointerdown', (pointer, localX, localY, event) => {
            if (event) {
                event.stopPropagation();
            }
            this.autoFireEnabled = !this.autoFireEnabled;
            if (this.autoFireEnabled) {
                this.autoFireText.setFill('#00ff88');
                this.drawRoundButtonUI('#00ff88', 0x001100);
            } else {
                this.autoFireText.setFill('#ff3333');
                this.drawRoundButtonUI('#ff3333', 0x110000);
            }
        });
        this.cursors = this.input.keyboard.createCursorKeys();
        this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
        this.physics.add.overlap(this.player, this.stars, (p, s) => {
            this.particles.setParticleTint(0xffea00);
            this.particles.explode(10, s.x, s.y);
            this.score += (s.getData('points') || 1);
            s.destroy();
            this.updateUI();
            if (this.stars.countActive() === 0) {
                this.nextLevel();
            }
        });
        this.physics.add.overlap(this.player, [this.powerups, this.heals], (p, item) => {
            if (item.texture.key === 'powerup') {
                this.activatePowerUp();
            } else {
                this.lives++;
            }
            item.destroy();
            this.updateUI();
        });
        this.physics.add.collider(this.bullets, [this.bombs, this.ufos], (bul, enemy) => {
            if (enemy.texture.key === 'redMob') {
                this.particles.setParticleTint(0xff1111);
            } else {
                this.particles.setParticleTint(0xff33ff);
            }
            this.particles.explode(16, enemy.x, enemy.y);
            bul.destroy();
            enemy.destroy();
            this.score += 50;
            this.updateUI();
        });
        this.physics.add.overlap(this.player, [this.bombs, this.ufos, this.enemyBullets], (p, enemy) => {
            if (this.isInvulnerable) {
                return;
            }
            if (enemy.texture.key === 'bullet') {
                enemy.destroy();
            }
            this.handleHit();
        });
        this.scale.on('resize', (gameSize) => {
            const w = gameSize.width;
            const h = gameSize.height;
            this.physics.world.setBounds(0, 0, w, h);
            if (this.scoreText) {
                this.scoreText.setPosition(40, 40);
            }
            if (this.livesText) {
                this.livesText.setPosition(w - 160, 40);
            }
            if (this.autoFireText) {
                this.autoFireText.setPosition(w - 80, h - 80);
            }
            this.drawRoundButtonUI(this.autoFireEnabled ? '#00ff88' : '#ff3333', this.autoFireEnabled ? 0x001100 : 0x110000);
            this.btnBg.setInteractive(new Phaser.Geom.Circle(w - 80, h - 80, 48), Phaser.Geom.Circle.Contains);
            
            const pSc = (w < 600) ? 0.9 : 1.1;
            if (this.player) this.player.setScale(pSc);
            
            if (this.bossActive && this.bossText) {
                this.bossText.setPosition(w / 2, 100);
            }
            this.updateUI();
        });
        this.updateUI();
        
        // Таймер преследования НЛО с адаптивной мобильной скоростью
        this.ufoTargetTimer = this.time.addEvent({
            delay: 600,
            callback: () => {
                if (this.gameOver) return;
                const speedMod = (this.scale.width < 600) ? 120 : 160;
                this.ufos.getChildren().forEach(ufo => {
                    if (ufo && ufo.active && ufo.body) {
                        this.physics.moveToObject(ufo, this.player, speedMod + (this.level * 4));
                    }
                });
            },
            loop: true
        });
    }
    drawRoundButtonUI(colorStr, bgColorHex) {
        const { width, height } = this.scale;
        const colorHex = Phaser.Display.Color.HexStringToColor(colorStr).color;
        this.btnBg.clear();
        this.btnBg.lineStyle(3, colorHex, 0.8);
        this.btnBg.fillStyle(bgColorHex, 0.7);
        this.btnBg.strokeCircle(width - 80, height - 80, 48);
        this.btnBg.fillCircle(width - 80, height - 80, 48);
        this.btnBg.setDepth(100);
    }
    handleHit() {
        if (this.isInvulnerable) {
            return;
        }
        this.lives--;
        this.updateUI();
        if (this.lives <= 0) {
            this.endGame('GameOver');
        } else {
            this.isInvulnerable = true;
            this.tweens.add({
                targets: this.player,
                alpha: 0.2,
                duration: 100,
                yoyo: true,
                repeat: 5,
                onComplete: () => {
                    this.isInvulnerable = false;
                    this.player.setAlpha(1);
                }
            });
        }
    }
    spawnStars() {
        if (this.level >= 7) {
            return;
        }
        for (let i = 0; i < Phaser.Math.Between(6, 12); i++) {
            let s = this.stars.create(Phaser.Math.Between(40, this.scale.width - 40), Phaser.Math.Between(60, this.scale.height - 180), 'star');
            s.setData('points', Phaser.Math.Between(1, 5));
        }
    }
    nextLevel() {
        this.level++;
        if (this.level === 7) {
            this.spawnBoss();
        } else {
            this.spawnStars();
            if (Phaser.Math.Between(1, 10) >= 7) {
                this.powerups.create(Phaser.Math.Between(100, this.scale.width - 100), 0, 'powerup').setVelocityY(100);
            }
            if (Phaser.Math.Between(1, 15) === 1) {
                this.heals.create(Phaser.Math.Between(100, this.scale.width - 100), 0, 'heal').setVelocityY(100);
            }
            
            // Адаптивная скорость врагов под размер дисплея смартфона
            const isMobile = (this.scale.width < 600);
            let enemyCount = Math.floor(this.level * (isMobile ? 1.0 : 1.3));
            const speedMin = isMobile ? -120 : -180;
            const speedMax = isMobile ? 120 : 180;
            const fallMin = isMobile ? 60 : 80;
            const fallMax = isMobile ? 130 : 180;

            for (let i = 0; i < enemyCount; i++) {
                // Краб с адаптивным размером хитбокса
                let crab = this.bombs.create(Phaser.Math.Between(40, this.scale.width - 40), -50, 'redMob').setScale(isMobile ? 0.75 : 1.1);
                crab.setCollideWorldBounds(true).setBounce(1).setVelocity(Phaser.Math.Between(speedMin, speedMax), Phaser.Math.Between(fallMin, fallMax));
                
                if (this.level > 2) {
                    let spawnX = Phaser.Math.Between(40, this.scale.width - 40);
                    // НЛО с адаптивным размером хитбокса
                    let ufo = this.ufos.create(spawnX, -50, 'pinkMob').setScale(isMobile ? 0.75 : 1.1);
                    ufo.setCollideWorldBounds(true).setBounce(1);
                    this.physics.moveToObject(ufo, this.player, (isMobile ? 120 : 160) + (this.level * 4));
                }
            }
        }
        this.updateUI();
    }
    spawnBoss() {
        const { width, height } = this.scale;
        this.bossActive = true;
        this.bossHP = 60;
        this.isBossDashing = false;
        this.spiralAngle = 0;

        const isMobile = (width < 600);
        // Масштаб босса уменьшен для мобильных устройств, чтобы не занимать весь экран
        const bossScale = isMobile ? 1.8 : 3.5;
        const bSpeed = isMobile ? 120 : 180;
        const bulletScale = isMobile ? 1.2 : 1.8;

        this.boss = this.physics.add.sprite(width / 2, 130, 'megaBoss').setCollideWorldBounds(true).setScale(bossScale);
        this.boss.setBounce(1);
        this.boss.setVelocityX(bSpeed);

        this.bossText = this.add.text(width / 2, 100, '', { 
            fontSize: '26px', 
            fill: '#ff3333', 
            fontFamily: 'Orbitron, Courier, monospace', 
            fontWeight: 'bold' 
        }).setOrigin(0.5);

        this.physics.add.collider(this.boss, this.bullets, (bossObject, bulletObject) => {
            bulletObject.destroy();
            if (this.bossActive && !this.gameOver) {
                this.bossHP--;
                this.updateUI();
                if (this.bossHP <= 0) {
                    this.winGame();
                }
            }
        });

        this.physics.add.overlap(this.player, this.boss, () => {
            if (this.bossActive && !this.gameOver) this.handleHit();
        });

        this.bossAttackEvent = this.time.addEvent({
            delay: 350,
            callback: () => {
                if (!this.bossActive || this.gameOver || this.isBossDashing) return;
                if (!this.player || !this.player.active) return;

                if (this.bossHP > 42) {
                    if (Phaser.Math.Between(1, 3) === 1) {
                        for (let i = -1; i <= 1; i++) {
                            let b = this.enemyBullets.create(this.boss.x, this.boss.y + 40, 'bullet').setTint(0xff1111).setScale(bulletScale);
                            if (b.body) this.physics.velocityFromAngle(90 + (i * 20), isMobile ? 260 : 320, b.body.velocity);
                        }
                    }
                } 
                else if (this.bossHP <= 42 && this.bossHP > 18) {
                    this.spiralAngle += 25;
                    for (let a = 0; a < 360; a += 90) {
                        let b = this.enemyBullets.create(this.boss.x, this.boss.y + 40, 'bullet').setTint(0xff00ff).setScale(isMobile ? 1.0 : 1.5);
                        if (b.body) this.physics.velocityFromAngle(this.spiralAngle + a, isMobile ? 190 : 250, b.body.velocity);
                    }
                }
            },
            loop: true
        });

        this.bossDashEvent = this.time.addEvent({
            delay: 4200,
            callback: () => {
                if (!this.bossActive || this.gameOver || this.bossHP > 18) return;
                if (!this.player || !this.player.active || !this.player.body) return;

                this.isBossDashing = true;
                this.boss.setTint(0xff1111);

                // Ограниченная скорость рывка для телефонов
                this.physics.moveToObject(this.boss, this.player, isMobile ? 480 : 680);

                this.time.delayedCall(800, () => {
                    if (!this.bossActive || this.gameOver) return;
                    
                    this.boss.setVelocity(0);
                    this.boss.clearTint();

                    for (let a = 0; a < 360; a += 36) {
                        let b = this.enemyBullets.create(this.boss.x, this.boss.y, 'bullet').setTint(0xffaa00).setScale(isMobile ? 1.3 : 2.0);
                        if (b.body) this.physics.velocityFromAngle(a, isMobile ? 240 : 310, b.body.velocity);
                    }

                    let returnX = Phaser.Math.Between(100, width - 100);
                    this.boss.setPosition(returnX, 150);
                    this.boss.setVelocityX(Phaser.Math.Between(0, 1) === 0 ? bSpeed : -bSpeed);
                    
                    this.isBossDashing = false;
                });
            },
            loop: true
        });

        this.bossBonusTimer = this.time.addEvent({ 
            delay: 14000, 
            callback: () => {
                if (!this.bossActive || this.gameOver) return;
                if (this.bossHP <= 18) this.bossBonusTimer.delay = 6500;
                let key = Phaser.Math.Between(1, 10) <= 6 ? 'powerup' : 'heal';
                this[key === 'powerup' ? 'powerups' : 'heals'].create(Phaser.Math.Between(100, width - 100), 0, key).setVelocityY(120);
            }, 
            loop: true 
        });
    }
    updateUI() {
        const { width } = this.scale;
        if (this.scoreText) {
            this.scoreText.setText(`SCORE: ${this.score} | LVL: ${this.level}`);
        }
        if (this.livesText) {
            this.livesText.setText(`HULL: ${'❤'.repeat(Math.max(0, this.lives))}`);
            this.livesText.setX(width - 150);
        }
        if (this.bossActive && this.bossText) {
            let phaseName = "ВЕЕР";
            if (this.bossHP <= 42 && this.bossHP > 18) phaseName = "ВИХРЬ";
            if (this.bossHP <= 18) phaseName = "ЯРОСТЬ";
            this.bossText.setText(`[ WARNING ] ARCHDEMON (${phaseName}): ${this.bossHP} HP`);
        }
    }
    activatePowerUp() {
        this.powerUpActive = true;
        this.player.setTint(0x00ff00);
        this.time.delayedCall(8000, () => {
            this.powerUpActive = false;
            if (!this.gameOver) {
                this.player.clearTint();
            }
        });
    }
    winGame() {
        this.bossActive = false;
        if (this.bossText) this.bossText.destroy();
        if (this.boss) this.boss.destroy();
        if (this.bossAttackEvent) this.bossAttackEvent.destroy();
        if (this.bossDashEvent) this.bossDashEvent.destroy();
        if (this.bossBonusTimer) this.bossBonusTimer.destroy();
        if (this.ufoTargetTimer) this.ufoTargetTimer.destroy();
        this.saveScore(this.nickname, this.score);
        this.scene.start('WinScene', { score: this.score, nickname: this.nickname });
    }
    endGame(nextScene) {
        this.gameOver = true;
        this.physics.pause();
        if (this.bossAttackEvent) this.bossAttackEvent.destroy();
        if (this.bossDashEvent) this.bossDashEvent.destroy();
        if (this.bossBonusTimer) this.bossBonusTimer.destroy();
        if (this.ufoTargetTimer) this.ufoTargetTimer.destroy();
        this.saveScore(this.nickname, this.score);
        this.time.delayedCall(1000, () => {
            this.scene.start(nextScene, { score: this.score, nickname: this.nickname });
        });
    }
    saveScore(name, score) {
        let scores = JSON.parse(localStorage.getItem('spaceShooterScores')) || [];
        scores.push({ name: name, score: score });
        scores.sort((a, b) => b.score - a.score);
        localStorage.setItem('spaceShooterScores', JSON.stringify(scores.slice(0, 5)));
    }
    update(time) {
        for (let s of this.gameStars) {
            s.y += (s.radius === 2) ? 2.5 : 1.2;
            if (s.y > this.scale.height) {
                s.y = 0;
            }
        }
        if (this.gameOver) {
            return;
        }
        if (this.player && this.player.body) {
            let isMovingUp = this.cursors.up.isDown;
            let isMovingSides = this.cursors.left.isDown || this.cursors.right.isDown;
            let isMovingDown = this.cursors.down.isDown;
            let touchActive = this.input.activePointer.isDown;
            let touchMovingUp = touchActive && (this.input.activePointer.y < this.player.y - 5);
            if ((isMovingUp || isMovingSides || touchMovingUp) && !isMovingDown) {
                this.particles.setParticleTint(0xffffff);
                this.particles.explode(1, this.player.x, this.player.y + 22);
            }
        }
        if (time > this.nextFire && (this.autoFireEnabled || this.spaceKey.isDown)) {
            this.fire(0, -600);
            if (this.powerUpActive) {
                this.fire(-180, -550);
                this.fire(180, -550);
            }
            this.nextFire = time + 200;
        }
        let pointer = this.input.activePointer;
        if (pointer.isDown) {
            // Исправлено: Смещение pointer.y - 50, чтобы палец на экране телефона не закрывал корабль игрока
            this.player.x = Phaser.Math.Linear(this.player.x, pointer.x, 0.2);
            this.player.y = Phaser.Math.Linear(this.player.y, pointer.y - 50, 0.2);
        } else {
            this.player.setVelocity(0);
            if (this.cursors.left.isDown) {
                this.player.setVelocityX(-450);
            } else if (this.cursors.right.isDown) {
                this.player.setVelocityX(450);
            }
            if (this.cursors.up.isDown) {
                this.player.setVelocityY(-450);
            } else if (this.cursors.down.isDown) {
                this.player.setVelocityY(450);
            }
        }

        if (this.bossActive && this.boss && !this.isBossDashing) {
            const isMob = (this.scale.width < 600);
            if (this.bossHP > 42) {
                if (Math.abs(this.boss.body.velocity.x) < 50) {
                    this.boss.setVelocityX(Phaser.Math.Between(0, 1) === 0 ? (isMob ? 120 : 180) : (isMob ? -120 : -180));
                }
            } else if (this.bossHP <= 42 && this.bossHP > 18) {
                this.boss.setVelocity(0);
                this.boss.x = Phaser.Math.Linear(this.boss.x, this.scale.width / 2, 0.05);
                this.boss.y = Phaser.Math.Linear(this.boss.y, 140, 0.05);
            } else if (this.bossHP <= 18) {
                this.boss.y = Phaser.Math.Linear(this.boss.y, 160, 0.05);
                if (Math.abs(this.boss.body.velocity.x) < 50) {
                    this.boss.setVelocityX(Phaser.Math.Between(0, 1) === 0 ? (isMob ? 200 : 280) : (isMob ? -200 : -280));
                }
            }
        }
        
        this.ufos.getChildren().forEach(u => {
            if (u.y > this.scale.height + 50) {
                u.destroy();
            }
        });
        this.bullets.getChildren().forEach(b => {
            if (b.y < -20) {
                b.destroy();
            }
        });
        this.enemyBullets.getChildren().forEach(b => {
            if (b.y > this.scale.height + 20) {
                b.destroy();
            }
        });
    }
    fire(vx, vy) {
        this.bullets.create(this.player.x, this.player.y - 20, 'bullet').setVelocity(vx, vy);
    }
}

class WinScene extends Phaser.Scene {
    constructor() { super('WinScene'); }
    init(data) { this.score = data.score; this.name = data.nickname; }
    create() {
        const { width, height } = this.scale;
        this.add.text(width / 2, height / 3, 'MISSION COMPLETE', { fontSize: '46px', fill: '#00ff88', fontFamily: 'Orbitron, Courier, monospace', fontWeight: 'bold' }).setOrigin(0.5);
        this.add.text(width / 2, height / 2, `PILOT: ${this.name}\nSCORE: ${this.score}`, { fontSize: '24px', fill: '#fff', align: 'center', fontFamily: 'Orbitron, Courier, monospace' }).setOrigin(0.5);
        let btn = this.add.text(width / 2, height * 0.7, '[ TERMINAL ]', { fontSize: '24px', fill: '#00f2ff', fontFamily: 'Orbitron, Courier, monospace' }).setOrigin(0.5).setInteractive({ useHandCursor: true });
        btn.on('pointerdown', () => { this.scene.start('MainMenu'); });
    }
}

class GameOver extends Phaser.Scene {
    constructor() { super('GameOver'); }
    init(data) { this.score = data.score; this.name = data.nickname; }
    create() {
        const { width, height } = this.scale;
        this.add.text(width / 2, height / 3, 'SIGNAL LOST', { fontSize: '46px', fill: '#ff3333', fontFamily: 'Orbitron, Courier, monospace', fontWeight: 'bold' }).setOrigin(0.5);
        this.add.text(width / 2, height / 2, `PILOT: ${this.name}\nFINAL SCORE: ${this.score}`, { fontSize: '24px', fill: '#fff', align: 'center', fontFamily: 'Orbitron, Courier, monospace' }).setOrigin(0.5);
        let btn = this.add.text(width / 2, height * 0.7, '[ REBOOT ]', { fontSize: '24px', fill: '#00ff88', fontFamily: 'Orbitron, Courier, monospace' }).setOrigin(0.5).setInteractive({ useHandCursor: true });
        btn.on('pointerdown', () => { this.scene.start('MainMenu'); });
    }
}

const config = {
    type: Phaser.AUTO,
    scale: { mode: Phaser.Scale.RESIZE, width: '100%', height: '100%' },
    backgroundColor: '#000000',
    physics: { default: 'arcade', arcade: { gravity: { y: 0 }, debug: false } },
    scene: [MainMenu, HighScores, GameScene, WinScene, GameOver]
};
const game = new Phaser.Game(config);
