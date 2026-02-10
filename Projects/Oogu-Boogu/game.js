// Game canvas setup
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Game state
const game = {
    score: 0,
    highScore: 0,
    coins: 0, // Currency for shop
    level: 1,
    running: true,
    state: 'title', // 'title', 'wardrobe', 'shop', 'playing', 'paused', 'gameover'
    keys: {},
    gravity: 0.5,
    friction: 0.8,
    levelCompleting: false, // Prevent multiple level completions
    pauseMenuSelection: 0, // 0 = Resume, 1 = Title Screen
    initialEnemyCount: 0 // Track initial enemies for level completion
};

// Shop system
const shop = {
    menuSection: 'weapons', // 'weapons', 'upgrades', 'powers'
    items: {
        weapons: [
            { id: 'sword_upgrade_1', name: 'Sharp Sword', description: '+5 damage', cost: 100, owned: false, effect: { damage: 5 } },
            { id: 'sword_upgrade_2', name: 'Master Sword', description: '+10 damage', cost: 250, owned: false, effect: { damage: 10 }, requires: 'sword_upgrade_1' },
            { id: 'range_upgrade', name: 'Long Blade', description: '+20 attack range', cost: 150, owned: false, effect: { range: 20 } }
        ],
        upgrades: [
            { id: 'health_upgrade_1', name: 'Health Boost I', description: '+20 max health', cost: 100, owned: false, effect: { maxHealth: 20 } },
            { id: 'health_upgrade_2', name: 'Health Boost II', description: '+30 max health', cost: 200, owned: false, effect: { maxHealth: 30 }, requires: 'health_upgrade_1' },
            { id: 'speed_upgrade', name: 'Speed Boost', description: '+1 movement speed', cost: 150, owned: false, effect: { speed: 1 } },
            { id: 'jump_upgrade', name: 'High Jump', description: '+2 jump power', cost: 120, owned: false, effect: { jumpPower: 2 } }
        ],
        powers: [
            { id: 'dash_upgrade', name: 'Quick Dash', description: 'Faster dash cooldown', cost: 180, owned: false, effect: { dashCooldown: 20 } },
            { id: 'double_jump', name: 'Double Jump', description: 'Jump twice in air', cost: 300, owned: false, effect: { doubleJump: true } },
            { id: 'lifesteal', name: 'Lifesteal', description: 'Heal 2HP per kill', cost: 250, owned: false, effect: { lifesteal: 2 } }
        ]
    }
};

// Load saved data from localStorage
function loadSaveData() {
    const savedHighScore = localStorage.getItem('ooguBoogu_highScore');
    const savedCoins = localStorage.getItem('ooguBoogu_coins');
    const savedShop = localStorage.getItem('ooguBoogu_shop');

    if (savedHighScore) game.highScore = parseInt(savedHighScore);
    if (savedCoins) game.coins = parseInt(savedCoins);
    if (savedShop) {
        const shopData = JSON.parse(savedShop);
        // Restore owned items
        Object.keys(shop.items).forEach(category => {
            shop.items[category].forEach(item => {
                if (shopData[item.id]) {
                    item.owned = true;
                }
            });
        });
    }
}

// Save data to localStorage
function saveData() {
    localStorage.setItem('ooguBoogu_highScore', game.highScore.toString());
    localStorage.setItem('ooguBoogu_coins', game.coins.toString());

    // Save owned items
    const shopData = {};
    Object.keys(shop.items).forEach(category => {
        shop.items[category].forEach(item => {
            if (item.owned) {
                shopData[item.id] = true;
            }
        });
    });
    localStorage.setItem('ooguBoogu_shop', JSON.stringify(shopData));
}

// Initialize save data on load
loadSaveData();

// Apply shop upgrades to player
function applyShopUpgrades() {
    // Reset to base stats
    player.baseDamage = 50;
    player.baseAttackRange = 45;
    player.baseMaxHealth = 100;
    player.baseSpeed = 5;
    player.baseJumpPower = 12;
    player.baseDashCooldown = 60;

    let totalDamage = player.baseDamage;
    let totalRange = player.baseAttackRange;
    let totalMaxHealth = player.baseMaxHealth;
    let totalSpeed = player.baseSpeed;
    let totalJumpPower = player.baseJumpPower;
    let totalDashCooldown = player.baseDashCooldown;

    player.hasDoubleJump = false;
    player.lifestealAmount = 0;
    player.hasJumped = false; // Track if player has used first jump

    // Apply all owned upgrades
    Object.keys(shop.items).forEach(category => {
        shop.items[category].forEach(item => {
            if (item.owned && item.effect) {
                if (item.effect.damage) totalDamage += item.effect.damage;
                if (item.effect.range) totalRange += item.effect.range;
                if (item.effect.maxHealth) totalMaxHealth += item.effect.maxHealth;
                if (item.effect.speed) totalSpeed += item.effect.speed;
                if (item.effect.jumpPower) totalJumpPower += item.effect.jumpPower;
                if (item.effect.dashCooldown) totalDashCooldown -= item.effect.dashCooldown;
                if (item.effect.doubleJump) player.hasDoubleJump = true;
                if (item.effect.lifesteal) player.lifestealAmount = item.effect.lifesteal;
            }
        });
    });

    // Apply calculated stats
    player.damage = totalDamage;
    player.attackRange = totalRange;
    player.maxHealth = totalMaxHealth;
    player.speed = totalSpeed;
    player.jumpPower = totalJumpPower;
    player.maxDashCooldown = Math.max(20, totalDashCooldown); // Min 20 frames

    // Ensure health doesn't exceed new max
    if (player.health > player.maxHealth) {
        player.health = player.maxHealth;
    }
}

// Customization options
const customization = {
    blobColors: ['#f5f5f8', '#ffb3ba', '#bae1ff', '#baffc9', '#ffffba', '#e0bbff',
                 '#ff0000', '#ff8c00', '#ffff00', '#32cd32', '#3498db', '#1e3a8a',
                 '#9b59b6', '#ff69b4', '#ffffff', '#000000', '#8b4513'],
    selectedColorIndex: 0,
    eyeColors: ['#000000', '#0066cc', '#ff0000', '#00cc00', '#9900cc',
                '#ff8c00', '#ffff00', '#32cd32', '#1e3a8a', '#ff1493',
                '#00ffff', '#ffffff', '#8b4513', '#ff69b4', '#7fff00'],
    selectedEyeIndex: 0,
    outfits: ['None', 'Hat', 'Bow', 'Headphones', 'Glasses', 'Bunny Ears', 'Flower', 'Mustache',
              'Cat Ears', 'Halo', 'Bandana', 'Horns', 'Wizard Hat', 'Propeller', 'Eyepatch', 'Antenna'],
    selectedOutfitIndex: 0,
    menuSection: 'color', // 'color', 'eyes', 'outfits'
    outfitScrollOffset: 0, // Scroll offset for outfit section
    colorScrollOffset: 0, // Scroll offset for color section
    eyeScrollOffset: 0 // Scroll offset for eye color section
};

// Dash trail particles
let dashTrails = [];

// Helper function to draw rounded rectangle
function roundRect(x, y, width, height, radius) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.arcTo(x + width, y, x + width, y + radius, radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.arcTo(x + width, y + height, x + width - radius, y + height, radius);
    ctx.lineTo(x + radius, y + height);
    ctx.arcTo(x, y + height, x, y + height - radius, radius);
    ctx.lineTo(x, y + radius);
    ctx.arcTo(x, y, x + radius, y, radius);
    ctx.closePath();
}

// Helper function to draw outfits on the blob (expects context to be already transformed to blob space)
function drawOutfit(outfitName) {
    if (outfitName === 'None') return;

    ctx.save();

    if (outfitName === 'Hat') {
        // Top hat
        ctx.fillStyle = '#1a1a1a';
        ctx.beginPath();
        ctx.ellipse(25, 5, 12, 3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(19, -8, 12, 13);
        ctx.fillStyle = '#8b0000';
        ctx.fillRect(19, 0, 12, 3);
    } else if (outfitName === 'Bow') {
        // Cute bow on top
        ctx.fillStyle = '#ff1493';
        // Left bow loop
        ctx.beginPath();
        ctx.arc(18, 8, 5, 0, Math.PI * 2);
        ctx.fill();
        // Right bow loop
        ctx.beginPath();
        ctx.arc(32, 8, 5, 0, Math.PI * 2);
        ctx.fill();
        // Center knot
        ctx.beginPath();
        ctx.arc(25, 8, 3, 0, Math.PI * 2);
        ctx.fill();
        // Bow tails
        ctx.fillStyle = '#ff1493';
        ctx.beginPath();
        ctx.moveTo(22, 11);
        ctx.lineTo(18, 16);
        ctx.lineTo(20, 11);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(28, 11);
        ctx.lineTo(32, 16);
        ctx.lineTo(30, 11);
        ctx.fill();
    } else if (outfitName === 'Headphones') {
        // Headphones
        ctx.strokeStyle = '#1a1a1a';
        ctx.fillStyle = '#ff6b6b';
        ctx.lineWidth = 4;
        // Headband
        ctx.beginPath();
        ctx.arc(25, 15, 14, Math.PI, 0, false);
        ctx.stroke();
        // Left ear cup
        ctx.beginPath();
        ctx.arc(11, 20, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2;
        ctx.stroke();
        // Right ear cup
        ctx.fillStyle = '#ff6b6b';
        ctx.beginPath();
        ctx.arc(39, 20, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
    } else if (outfitName === 'Glasses') {
        // Cool glasses
        ctx.strokeStyle = '#000';
        ctx.fillStyle = 'rgba(102, 179, 255, 0.3)';
        ctx.lineWidth = 2;
        // Left lens
        ctx.beginPath();
        ctx.arc(18, 20, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Right lens
        ctx.beginPath();
        ctx.arc(32, 20, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Bridge
        ctx.beginPath();
        ctx.moveTo(24, 20);
        ctx.lineTo(26, 20);
        ctx.stroke();
        // Left arm
        ctx.beginPath();
        ctx.moveTo(12, 20);
        ctx.lineTo(8, 18);
        ctx.stroke();
        // Right arm
        ctx.beginPath();
        ctx.moveTo(38, 20);
        ctx.lineTo(42, 18);
        ctx.stroke();
    } else if (outfitName === 'Bunny Ears') {
        // Bunny ears
        ctx.fillStyle = '#ffb3d9';
        // Left ear outer
        ctx.beginPath();
        ctx.ellipse(15, 5, 4, 12, -0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2;
        ctx.stroke();
        // Left ear inner
        ctx.fillStyle = '#ff69b4';
        ctx.beginPath();
        ctx.ellipse(15, 5, 2, 8, -0.3, 0, Math.PI * 2);
        ctx.fill();
        // Right ear outer
        ctx.fillStyle = '#ffb3d9';
        ctx.beginPath();
        ctx.ellipse(35, 5, 4, 12, 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2;
        ctx.stroke();
        // Right ear inner
        ctx.fillStyle = '#ff69b4';
        ctx.beginPath();
        ctx.ellipse(35, 5, 2, 8, 0.3, 0, Math.PI * 2);
        ctx.fill();
    } else if (outfitName === 'Flower') {
        // Flower on head
        // Petals
        ctx.fillStyle = '#ff69b4';
        for (let i = 0; i < 6; i++) {
            const angle = (i * Math.PI * 2) / 6;
            const petalX = 25 + Math.cos(angle) * 6;
            const petalY = 8 + Math.sin(angle) * 6;
            ctx.beginPath();
            ctx.arc(petalX, petalY, 4, 0, Math.PI * 2);
            ctx.fill();
        }
        // Center
        ctx.fillStyle = '#ffd700';
        ctx.beginPath();
        ctx.arc(25, 8, 3, 0, Math.PI * 2);
        ctx.fill();
    } else if (outfitName === 'Mustache') {
        // Fancy mustache
        ctx.fillStyle = '#000';
        ctx.beginPath();
        // Left mustache
        ctx.moveTo(25, 30);
        ctx.bezierCurveTo(20, 28, 15, 30, 12, 28);
        ctx.bezierCurveTo(10, 26, 12, 24, 15, 26);
        ctx.bezierCurveTo(18, 27, 22, 28, 25, 28);
        ctx.closePath();
        ctx.fill();
        // Right mustache
        ctx.beginPath();
        ctx.moveTo(25, 30);
        ctx.bezierCurveTo(30, 28, 35, 30, 38, 28);
        ctx.bezierCurveTo(40, 26, 38, 24, 35, 26);
        ctx.bezierCurveTo(32, 27, 28, 28, 25, 28);
        ctx.closePath();
        ctx.fill();
    } else if (outfitName === 'Cat Ears') {
        // Cat ears
        ctx.fillStyle = '#ffa500';
        // Left ear
        ctx.beginPath();
        ctx.moveTo(12, 12);
        ctx.lineTo(8, 2);
        ctx.lineTo(18, 8);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2;
        ctx.stroke();
        // Left ear inner
        ctx.fillStyle = '#ffb347';
        ctx.beginPath();
        ctx.moveTo(13, 10);
        ctx.lineTo(10, 4);
        ctx.lineTo(16, 9);
        ctx.closePath();
        ctx.fill();
        // Right ear
        ctx.fillStyle = '#ffa500';
        ctx.beginPath();
        ctx.moveTo(38, 12);
        ctx.lineTo(42, 2);
        ctx.lineTo(32, 8);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2;
        ctx.stroke();
        // Right ear inner
        ctx.fillStyle = '#ffb347';
        ctx.beginPath();
        ctx.moveTo(37, 10);
        ctx.lineTo(40, 4);
        ctx.lineTo(34, 9);
        ctx.closePath();
        ctx.fill();
    } else if (outfitName === 'Halo') {
        // Angel halo
        ctx.strokeStyle = '#ffd700';
        ctx.fillStyle = '#ffed4e';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(25, -2, 12, 4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Glow
        ctx.strokeStyle = 'rgba(255, 237, 78, 0.5)';
        ctx.lineWidth = 5;
        ctx.stroke();
    } else if (outfitName === 'Bandana') {
        // Bandana
        ctx.fillStyle = '#ff0000';
        // Main bandana
        ctx.beginPath();
        ctx.moveTo(8, 12);
        ctx.lineTo(42, 12);
        ctx.lineTo(40, 20);
        ctx.lineTo(10, 20);
        ctx.closePath();
        ctx.fill();
        // Knot at back
        ctx.beginPath();
        ctx.arc(45, 15, 4, 0, Math.PI * 2);
        ctx.fill();
        // Pattern dots
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(15, 16, 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(20, 16, 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(25, 16, 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(30, 16, 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(35, 16, 1.5, 0, Math.PI * 2);
        ctx.fill();
    } else if (outfitName === 'Horns') {
        // Devil horns
        ctx.fillStyle = '#8b0000';
        // Left horn
        ctx.beginPath();
        ctx.moveTo(12, 10);
        ctx.quadraticCurveTo(8, 8, 6, 0);
        ctx.quadraticCurveTo(10, 4, 14, 8);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2;
        ctx.stroke();
        // Right horn
        ctx.beginPath();
        ctx.moveTo(38, 10);
        ctx.quadraticCurveTo(42, 8, 44, 0);
        ctx.quadraticCurveTo(40, 4, 36, 8);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2;
        ctx.stroke();
        // Horn highlights
        ctx.fillStyle = '#ff6b6b';
        ctx.beginPath();
        ctx.arc(10, 5, 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(40, 5, 1.5, 0, Math.PI * 2);
        ctx.fill();
    } else if (outfitName === 'Wizard Hat') {
        // Wizard hat
        ctx.fillStyle = '#4169e1';
        // Hat cone
        ctx.beginPath();
        ctx.moveTo(10, 10);
        ctx.lineTo(25, -10);
        ctx.lineTo(40, 10);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2;
        ctx.stroke();
        // Hat brim
        ctx.fillStyle = '#4169e1';
        ctx.beginPath();
        ctx.ellipse(25, 10, 16, 4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Stars
        ctx.fillStyle = '#ffd700';
        ctx.font = '10px Arial';
        ctx.fillText('★', 22, 2);
        ctx.fillText('★', 18, 7);
        ctx.fillText('★', 28, 5);
    } else if (outfitName === 'Propeller') {
        // Propeller hat
        ctx.fillStyle = '#ff6347';
        // Cap base
        ctx.beginPath();
        ctx.arc(25, 8, 10, 0, Math.PI, true);
        ctx.fill();
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2;
        ctx.stroke();
        // Propeller
        ctx.fillStyle = '#ffd700';
        ctx.save();
        ctx.translate(25, 0);
        // Blades
        ctx.fillRect(-12, -2, 24, 4);
        ctx.strokeRect(-12, -2, 24, 4);
        ctx.fillRect(-2, -12, 4, 24);
        ctx.strokeRect(-2, -12, 4, 24);
        // Center
        ctx.fillStyle = '#ff6347';
        ctx.beginPath();
        ctx.arc(0, 0, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
    } else if (outfitName === 'Eyepatch') {
        // Pirate eyepatch
        ctx.strokeStyle = '#000';
        ctx.fillStyle = '#1a1a1a';
        ctx.lineWidth = 2;
        // Strap
        ctx.beginPath();
        ctx.moveTo(5, 18);
        ctx.quadraticCurveTo(25, 12, 45, 18);
        ctx.stroke();
        // Patch over left eye
        ctx.beginPath();
        ctx.ellipse(18, 20, 8, 9, -0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
    } else if (outfitName === 'Antenna') {
        // Alien antenna
        ctx.strokeStyle = '#00ff00';
        ctx.lineWidth = 2;
        // Left antenna
        ctx.beginPath();
        ctx.moveTo(15, 10);
        ctx.quadraticCurveTo(12, 0, 10, -5);
        ctx.stroke();
        ctx.fillStyle = '#00ff00';
        ctx.beginPath();
        ctx.arc(10, -5, 3, 0, Math.PI * 2);
        ctx.fill();
        // Right antenna
        ctx.strokeStyle = '#00ff00';
        ctx.beginPath();
        ctx.moveTo(35, 10);
        ctx.quadraticCurveTo(38, 0, 40, -5);
        ctx.stroke();
        ctx.fillStyle = '#00ff00';
        ctx.beginPath();
        ctx.arc(40, -5, 3, 0, Math.PI * 2);
        ctx.fill();
        // Glow effect
        ctx.fillStyle = 'rgba(0, 255, 0, 0.3)';
        ctx.beginPath();
        ctx.arc(10, -5, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(40, -5, 5, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.restore();
}

// Player (Oogu Boogu)
const player = {
    x: 100,
    y: 100,
    width: 40,
    height: 50,
    velocityX: 0,
    velocityY: 0,
    speed: 5,
    jumpPower: 12,
    onGround: false,
    health: 100,
    maxHealth: 100,
    color: '#53d769',
    attacking: false,
    attackCooldown: 0,
    attackDuration: 15,
    attackRange: 45, // Reduced from 60 to 45
    damage: 50, // 2-hit kill on most enemies
    hitEnemies: [], // Track enemies hit during current attack
    facingRight: true,
    dashing: false,
    dashDuration: 0,
    dashCooldown: 0,
    dashSpeed: 15,
    dashMaxDuration: 10,
    // Shop upgrade properties
    hasDoubleJump: false,
    hasJumped: false,
    lifestealAmount: 0,
    maxDashCooldown: 60,
    jumpKeyWasPressed: false, // Track if jump key was already down
    // Dash-slash combo
    dashSlashWindow: 0, // Frames remaining to do dash-slash
    isDashSlash: false // Current attack is a dash-slash
};

// Apply any owned upgrades from previous sessions
applyShopUpgrades();

// Level layouts - different platforms for each level type
const levelLayouts = [
    // Layout 1 - Simple platforms
    [
        { x: 0, y: 550, width: 800, height: 50, color: '#16213e' },
        { x: 200, y: 450, width: 150, height: 20, color: '#16213e' },
        { x: 450, y: 350, width: 150, height: 20, color: '#16213e' },
        { x: 100, y: 300, width: 120, height: 20, color: '#16213e' },
        { x: 600, y: 450, width: 150, height: 20, color: '#16213e' }
    ],
    // Layout 2 - Vertical challenge
    [
        { x: 0, y: 550, width: 800, height: 50, color: '#16213e' },
        { x: 50, y: 450, width: 100, height: 20, color: '#16213e' },
        { x: 650, y: 450, width: 100, height: 20, color: '#16213e' },
        { x: 350, y: 380, width: 100, height: 20, color: '#16213e' },
        { x: 150, y: 300, width: 100, height: 20, color: '#16213e' },
        { x: 550, y: 300, width: 100, height: 20, color: '#16213e' },
        { x: 350, y: 200, width: 120, height: 20, color: '#16213e' }
    ],
    // Layout 3 - Wide gaps
    [
        { x: 0, y: 550, width: 800, height: 50, color: '#16213e' },
        { x: 50, y: 400, width: 130, height: 20, color: '#16213e' },
        { x: 320, y: 350, width: 160, height: 20, color: '#16213e' },
        { x: 620, y: 400, width: 130, height: 20, color: '#16213e' },
        { x: 200, y: 250, width: 100, height: 20, color: '#16213e' },
        { x: 500, y: 250, width: 100, height: 20, color: '#16213e' }
    ],
    // Layout 4 - Maze-like
    [
        { x: 0, y: 550, width: 800, height: 50, color: '#16213e' },
        { x: 100, y: 470, width: 120, height: 20, color: '#16213e' },
        { x: 300, y: 470, width: 120, height: 20, color: '#16213e' },
        { x: 500, y: 470, width: 120, height: 20, color: '#16213e' },
        { x: 200, y: 370, width: 100, height: 20, color: '#16213e' },
        { x: 450, y: 370, width: 100, height: 20, color: '#16213e' },
        { x: 80, y: 270, width: 100, height: 20, color: '#16213e' },
        { x: 350, y: 270, width: 100, height: 20, color: '#16213e' },
        { x: 620, y: 270, width: 100, height: 20, color: '#16213e' }
    ]
];

let platforms = [];
let obstacles = [];

// Enemies array
let enemies = [];

// Load level with platforms, enemies, and obstacles
function loadLevel() {
    // Apply shop upgrades to player (on first level)
    if (game.level === 1) {
        applyShopUpgrades();
        player.health = player.maxHealth; // Full health on new game
    }

    // Select platform layout (cycle through layouts)
    const layoutIndex = (game.level - 1) % levelLayouts.length;
    platforms = JSON.parse(JSON.stringify(levelLayouts[layoutIndex])); // Deep copy

    // Spawn enemies based on level
    spawnEnemies();

    // Spawn obstacles (start appearing from level 3)
    spawnObstacles();
}

// Function to spawn enemies for current level
function spawnEnemies() {
    enemies = [];

    // Different enemy counts based on level (max 10)
    let numEnemies;
    if (game.level === 1) numEnemies = 2;
    else if (game.level === 2) numEnemies = 3;
    else if (game.level === 3) numEnemies = 4;
    else if (game.level === 4) numEnemies = 5;
    else numEnemies = Math.min(5 + Math.floor((game.level - 4) / 2), 10); // Gradually increase, max 10

    // Store initial enemy count for level completion check
    game.initialEnemyCount = numEnemies;

    const enemyHealth = 50 + (game.level - 1) * 10; // Enemies get tougher
    const minDistanceFromPlayer = 200; // Minimum safe distance from player spawn
    const playerSpawnX = 100; // Player starts at x: 100
    const playerSpawnY = 100; // Player starts at y: 100

    for (let i = 0; i < numEnemies; i++) {
        let startX, platform, platformIndex;
        let attempts = 0;
        const maxAttempts = 20;

        // Keep trying to find a valid spawn position away from player
        do {
            platformIndex = Math.floor(Math.random() * (platforms.length - 1)) + 1; // Skip ground platform
            platform = platforms[platformIndex];
            const patrolStart = platform.x;
            const patrolEnd = platform.x + platform.width - 35;
            startX = patrolStart + Math.random() * (patrolEnd - patrolStart);

            // Calculate distance from player spawn
            const dx = startX - playerSpawnX;
            const dy = (platform.y - 45) - playerSpawnY;
            const distance = Math.sqrt(dx * dx + dy * dy);

            // Valid if far enough from player
            if (distance >= minDistanceFromPlayer) {
                break;
            }

            attempts++;
        } while (attempts < maxAttempts);

        // If we couldn't find a good spot after many attempts, skip this enemy
        if (attempts >= maxAttempts) {
            continue;
        }

        const patrolStart = platform.x;
        const patrolEnd = platform.x + platform.width - 35;
        const baseSpeed = 1.5 + game.level * 0.3;

        // Randomize enemy behavior - some aggressive (far aggro), some defensive (close aggro)
        const aggroVariants = [120, 150, 200, 250, 300]; // Different aggro ranges
        const selectedAggroRange = aggroVariants[Math.floor(Math.random() * aggroVariants.length)];

        enemies.push({
            x: startX,
            y: platform.y - 45, // Positioned exactly on platform
            width: 35,
            height: 45,
            velocityX: Math.random() < 0.5 ? baseSpeed : -baseSpeed, // Random initial direction
            velocityY: 0, // No initial falling
            health: enemyHealth,
            maxHealth: enemyHealth,
            color: '#e74c3c',
            patrolStart: patrolStart,
            patrolEnd: patrolEnd,
            onGround: true, // Start grounded on platform
            attacking: false,
            attackCooldown: 0,
            attackDuration: 15,
            attackRange: 50,
            damage: 5, // 5 damage per hit
            jumpPower: 10,
            aggroRange: selectedAggroRange, // Varied distance to detect player
            chaseOffset: (Math.random() - 0.5) * 120, // Random offset to prevent stacking
            speedVariation: 0.8 + Math.random() * 0.4 // Speed multiplier: 0.8 to 1.2
        });
    }
}

// Function to spawn obstacles
function spawnObstacles() {
    obstacles = [];

    // Start adding obstacles from level 3
    if (game.level < 3) return;

    const numObstacles = Math.min(game.level - 2, 6); // Max 6 obstacles

    for (let i = 0; i < numObstacles; i++) {
        const platformIndex = Math.floor(Math.random() * (platforms.length - 1)) + 1;
        const platform = platforms[platformIndex];
        const obstacleX = platform.x + Math.random() * (platform.width - 30);

        obstacles.push({
            x: obstacleX,
            y: platform.y - 20,
            width: 30,
            height: 20,
            damage: 10 + game.level * 2,
            color: '#ff6b6b',
            type: 'spike'
        });
    }
}

// Input handling
document.addEventListener('keydown', (e) => {
    // Start game from title screen with Space or Enter only
    if (game.state === 'title' && (e.code === 'Space' || e.code === 'Enter')) {
        game.state = 'playing';
        loadLevel();
        e.preventDefault();
        return;
    }

    // Pause menu navigation
    if (game.state === 'paused') {
        if (e.code === 'Escape') {
            game.state = 'playing';
            return;
        }
        if (e.code === 'ArrowUp' || e.code === 'KeyW') {
            game.pauseMenuSelection = 0;
        }
        if (e.code === 'ArrowDown' || e.code === 'KeyS') {
            game.pauseMenuSelection = 1;
        }
        if (e.code === 'Space' || e.code === 'Enter') {
            if (game.pauseMenuSelection === 0) {
                // Resume
                game.state = 'playing';
            } else {
                // Title Screen
                game.state = 'title';
                game.score = 0;
                game.level = 1;
                player.health = player.maxHealth;
                player.x = 100;
                player.y = 100;
                enemies = [];
                platforms = [];
                obstacles = [];
            }
            e.preventDefault();
        }
        return;
    }

    // Pause game with ESC
    if (e.code === 'Escape' && game.state === 'playing') {
        game.state = 'paused';
        game.pauseMenuSelection = 0;
        return;
    }

    if (game.state !== 'playing') return;

    game.keys[e.code] = true;

    // Attack with Space
    if (e.code === 'Space' && player.attackCooldown <= 0 && !player.dashing) {
        player.attacking = true;
        player.attackCooldown = 30;
        player.hitEnemies = []; // Reset hit enemies for new attack

        // Check for dash-slash combo
        if (player.dashSlashWindow > 0) {
            player.isDashSlash = true;
            player.dashSlashWindow = 0; // Consume the dash-slash opportunity
        } else {
            player.isDashSlash = false;
        }

        e.preventDefault(); // Prevent page scroll
    }

    // Dash with C
    if (e.code === 'KeyC' && player.dashCooldown <= 0 && !player.dashing) {
        player.dashing = true;
        player.dashDuration = player.dashMaxDuration;
        player.dashCooldown = player.maxDashCooldown || 60; // Use upgraded cooldown or default
    }
});

document.addEventListener('keyup', (e) => {
    game.keys[e.code] = false;
});

// Mouse click handling
canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    // Title screen buttons
    if (game.state === 'title') {
        const buttonWidth = 240;
        const buttonHeight = 70;

        // PLAY button (updated coordinates)
        const playButtonX = canvas.width / 2;
        const playButtonY = 350;
        if (mouseX >= playButtonX - buttonWidth / 2 &&
            mouseX <= playButtonX + buttonWidth / 2 &&
            mouseY >= playButtonY - buttonHeight / 2 &&
            mouseY <= playButtonY + buttonHeight / 2) {
            game.state = 'playing';
            loadLevel();
        }

        // WARDROBE and SHOP buttons (side by side)
        const btnWidth = 180;
        const btnHeight = 60;
        const btnY = 470;
        const btnSpacing = 30;
        const wardrobeButtonX = canvas.width / 2 - btnWidth / 2 - btnSpacing / 2;
        const shopButtonX = canvas.width / 2 + btnWidth / 2 + btnSpacing / 2;

        if (mouseX >= wardrobeButtonX - btnWidth / 2 &&
            mouseX <= wardrobeButtonX + btnWidth / 2 &&
            mouseY >= btnY - btnHeight / 2 &&
            mouseY <= btnY + btnHeight / 2) {
            game.state = 'wardrobe';
        }

        if (mouseX >= shopButtonX - btnWidth / 2 &&
            mouseX <= shopButtonX + btnWidth / 2 &&
            mouseY >= btnY - btnHeight / 2 &&
            mouseY <= btnY + btnHeight / 2) {
            game.state = 'shop';
        }
    }

    // Pause menu buttons
    if (game.state === 'paused') {
        const menuX = canvas.width / 2;
        const resumeY = 330;
        const titleY = 390;
        const optionWidth = 300;
        const optionHeight = 50;

        // Resume button
        if (mouseX >= menuX - optionWidth / 2 && mouseX <= menuX + optionWidth / 2 &&
            mouseY >= resumeY - optionHeight / 2 && mouseY <= resumeY + optionHeight / 2) {
            game.state = 'playing';
        }

        // Title Screen button
        if (mouseX >= menuX - optionWidth / 2 && mouseX <= menuX + optionWidth / 2 &&
            mouseY >= titleY - optionHeight / 2 && mouseY <= titleY + optionHeight / 2) {
            game.state = 'title';
            game.score = 0;
            game.level = 1;
            player.health = player.maxHealth;
            player.x = 100;
            player.y = 100;
            enemies = [];
            platforms = [];
            obstacles = [];
        }
    }

    // Wardrobe screen buttons
    if (game.state === 'wardrobe') {
        // Menu sidebar clicks
        const menuX = 80;
        const menuStartY = 150;
        const menuItems = ['color', 'eyes', 'outfits'];
        menuItems.forEach((item, index) => {
            const menuY = menuStartY + index * 80;
            if (mouseX >= menuX - 50 && mouseX <= menuX + 70 &&
                mouseY >= menuY - 25 && mouseY <= menuY + 25) {
                customization.menuSection = item;
                // Reset scroll when changing sections
                customization.outfitScrollOffset = 0;
                customization.colorScrollOffset = 0;
                customization.eyeScrollOffset = 0;
            }
        });

        // Color selection boxes
        if (customization.menuSection === 'color') {
            const colorBoxSize = 55;
            const spacing = 10;
            const cols = 6;
            const totalWidth = cols * colorBoxSize + (cols - 1) * spacing;
            const startX = canvas.width / 2 - totalWidth / 2;
            const startY = 310;
            const viewportY = startY;
            const viewportHeight = canvas.height - startY - 80;

            customization.blobColors.forEach((color, index) => {
                const col = index % cols;
                const row = Math.floor(index / cols);
                const boxX = startX + col * (colorBoxSize + spacing);
                const boxY = startY + row * (colorBoxSize + spacing) - customization.colorScrollOffset;

                if (boxY + colorBoxSize >= viewportY && boxY <= viewportY + viewportHeight) {
                    if (mouseX >= boxX && mouseX <= boxX + colorBoxSize &&
                        mouseY >= boxY && mouseY <= boxY + colorBoxSize) {
                        customization.selectedColorIndex = index;
                    }
                }
            });
        }

        // Eye color selection
        if (customization.menuSection === 'eyes') {
            const colorBoxSize = 55;
            const spacing = 10;
            const cols = 5;
            const totalWidth = cols * colorBoxSize + (cols - 1) * spacing;
            const startX = canvas.width / 2 - totalWidth / 2;
            const startY = 320;
            const viewportY = startY;
            const viewportHeight = canvas.height - startY - 80;

            customization.eyeColors.forEach((color, index) => {
                const col = index % cols;
                const row = Math.floor(index / cols);
                const boxX = startX + col * (colorBoxSize + spacing);
                const boxY = startY + row * (colorBoxSize + spacing) - customization.eyeScrollOffset;

                if (boxY + colorBoxSize >= viewportY && boxY <= viewportY + viewportHeight) {
                    if (mouseX >= boxX && mouseX <= boxX + colorBoxSize &&
                        mouseY >= boxY && mouseY <= boxY + colorBoxSize) {
                        customization.selectedEyeIndex = index;
                    }
                }
            });
        }

        // Outfit selection
        if (customization.menuSection === 'outfits') {
            const cols = 5;
            const buttonWidth = 75;
            const buttonHeight = 85;
            const spacing = 8;
            const totalWidth = cols * buttonWidth + (cols - 1) * spacing;
            const startX = canvas.width / 2 - totalWidth / 2;
            const startY = 315;
            const viewportY = startY;
            const viewportHeight = canvas.height - startY - 80;

            customization.outfits.forEach((outfit, index) => {
                const col = index % cols;
                const row = Math.floor(index / cols);
                const buttonX = startX + col * (buttonWidth + spacing);
                const buttonY = startY + row * (buttonHeight + spacing) - customization.outfitScrollOffset;

                // Only check clicks if button is visible in viewport
                if (buttonY + buttonHeight >= viewportY && buttonY <= viewportY + viewportHeight) {
                    if (mouseX >= buttonX && mouseX <= buttonX + buttonWidth &&
                        mouseY >= buttonY && mouseY <= buttonY + buttonHeight) {
                        customization.selectedOutfitIndex = index;
                    }
                }
            });
        }

        // Back button - bottom right corner
        const backButtonX = canvas.width - 110;
        const backButtonY = canvas.height - 40;
        const backButtonWidth = 100;
        const backButtonHeight = 50;
        if (mouseX >= backButtonX - backButtonWidth / 2 && mouseX <= backButtonX + backButtonWidth / 2 &&
            mouseY >= backButtonY - backButtonHeight / 2 && mouseY <= backButtonY + backButtonHeight / 2) {
            game.state = 'title';
        }
    }

    // Shop screen buttons
    if (game.state === 'shop') {
        // Menu sidebar clicks
        const menuX = 80;
        const menuStartY = 180;
        const menuItems = ['weapons', 'upgrades', 'powers'];
        menuItems.forEach((item, index) => {
            const menuY = menuStartY + index * 80;
            if (mouseX >= menuX - 60 && mouseX <= menuX + 80 &&
                mouseY >= menuY - 30 && mouseY <= menuY + 30) {
                shop.menuSection = item;
            }
        });

        // Item purchase clicks
        const items = shop.items[shop.menuSection];
        const startX = 250;
        const startY = 200;
        const itemWidth = 480;
        const itemHeight = 90;
        const spacing = 15;

        items.forEach((item, index) => {
            const itemY = startY + index * (itemHeight + spacing);
            const canAfford = game.coins >= item.cost;
            const isLocked = item.requires && !shop.items[Object.keys(shop.items).find(cat =>
                shop.items[cat].find(i => i.id === item.requires)
            )].find(i => i.id === item.requires)?.owned;

            if (!item.owned && !isLocked && canAfford) {
                if (mouseX >= startX && mouseX <= startX + itemWidth &&
                    mouseY >= itemY && mouseY <= itemY + itemHeight) {
                    // Purchase item
                    game.coins -= item.cost;
                    item.owned = true;
                    saveData();
                    applyShopUpgrades(); // Apply upgrades immediately
                }
            }
        });

        // Back button
        const backButtonX = canvas.width - 110;
        const backButtonY = canvas.height - 40;
        if (mouseX >= backButtonX - 50 && mouseX <= backButtonX + 50 &&
            mouseY >= backButtonY - 25 && mouseY <= backButtonY + 25) {
            game.state = 'title';
        }
    }

    // Game Over screen buttons
    if (game.state === 'gameover') {
        const buttonWidth = 240;
        const buttonHeight = 70;
        const buttonX = canvas.width / 2;
        const buttonY = canvas.height / 2 + 160;

        // Play Again button
        if (mouseX >= buttonX - buttonWidth / 2 &&
            mouseX <= buttonX + buttonWidth / 2 &&
            mouseY >= buttonY - buttonHeight / 2 &&
            mouseY <= buttonY + buttonHeight / 2) {
            // Reset game state
            game.state = 'playing';
            game.score = 0;
            game.level = 1;
            player.health = player.maxHealth;
            player.x = 100;
            player.y = 100;
            player.velocityX = 0;
            player.velocityY = 0;
            enemies = [];
            platforms = [];
            obstacles = [];
            loadLevel();
        }
    }
});

// Mouse wheel handling for scrolling in wardrobe
canvas.addEventListener('wheel', (e) => {
    if (game.state === 'wardrobe') {
        e.preventDefault();

        // Scroll amount
        const scrollAmount = e.deltaY > 0 ? 30 : -30;

        if (customization.menuSection === 'outfits') {
            customization.outfitScrollOffset += scrollAmount;

            // Calculate max scroll based on content height
            const cols = 5;
            const rows = Math.ceil(customization.outfits.length / cols);
            const buttonHeight = 85;
            const spacing = 8;
            const startY = 315;
            const contentHeight = rows * (buttonHeight + spacing);
            const viewportHeight = canvas.height - startY - 80; // Leave space for back button
            const maxScroll = Math.max(0, contentHeight - viewportHeight);

            // Clamp scroll offset
            customization.outfitScrollOffset = Math.max(0, Math.min(customization.outfitScrollOffset, maxScroll));
        } else if (customization.menuSection === 'color') {
            customization.colorScrollOffset += scrollAmount;

            // Calculate max scroll for colors
            const colorBoxSize = 55;
            const spacing = 10;
            const cols = 6; // 6 colors per row
            const rows = Math.ceil(customization.blobColors.length / cols);
            const startY = 310;
            const contentHeight = rows * (colorBoxSize + spacing);
            const viewportHeight = canvas.height - startY - 80;
            const maxScroll = Math.max(0, contentHeight - viewportHeight);

            customization.colorScrollOffset = Math.max(0, Math.min(customization.colorScrollOffset, maxScroll));
        } else if (customization.menuSection === 'eyes') {
            customization.eyeScrollOffset += scrollAmount;

            // Calculate max scroll for eye colors
            const colorBoxSize = 55;
            const spacing = 10;
            const cols = 5; // 5 colors per row
            const rows = Math.ceil(customization.eyeColors.length / cols);
            const startY = 320;
            const contentHeight = rows * (colorBoxSize + spacing);
            const viewportHeight = canvas.height - startY - 80;
            const maxScroll = Math.max(0, contentHeight - viewportHeight);

            customization.eyeScrollOffset = Math.max(0, Math.min(customization.eyeScrollOffset, maxScroll));
        }
    }
});

// Collision detection
function checkCollision(rect1, rect2) {
    return rect1.x < rect2.x + rect2.width &&
           rect1.x + rect1.width > rect2.x &&
           rect1.y < rect2.y + rect2.height &&
           rect1.y + rect1.height > rect2.y;
}

// Player update
function updatePlayer() {
    // Dash handling
    if (player.dashing) {
        player.dashDuration--;
        // Fast horizontal movement during dash
        player.velocityX = player.facingRight ? player.dashSpeed : -player.dashSpeed;

        // Create dash trail
        if (Math.random() < 0.5) { // 50% chance each frame
            dashTrails.push({
                x: player.x,
                y: player.y,
                width: player.width,
                height: player.height,
                opacity: 0.6,
                life: 15
            });
        }

        if (player.dashDuration <= 0) {
            player.dashing = false;
            player.dashSlashWindow = 30; // 30 frames (~0.5 seconds) to perform dash-slash
        }
    } else {
        // Normal horizontal movement
        if (game.keys['ArrowLeft'] || game.keys['KeyA']) {
            player.velocityX = -player.speed;
            player.facingRight = false;
        } else if (game.keys['ArrowRight'] || game.keys['KeyD']) {
            player.velocityX = player.speed;
            player.facingRight = true;
        } else {
            player.velocityX *= game.friction;
        }
    }

    // Dash cooldown
    if (player.dashCooldown > 0) {
        player.dashCooldown--;
    }

    // Jumping with arrow keys or W (Space is handled in keydown event)
    const jumpKeyPressed = game.keys['ArrowUp'] || game.keys['KeyW'];

    if (jumpKeyPressed && !player.dashing) {
        // Only jump if key was just pressed (not held down)
        if (!player.jumpKeyWasPressed) {
            if (player.onGround) {
                player.velocityY = -player.jumpPower;
                player.onGround = false;
                player.hasJumped = false; // Reset double jump on ground
            } else if (player.hasDoubleJump && !player.hasJumped && !player.onGround) {
                // Double jump
                player.velocityY = -player.jumpPower;
                player.hasJumped = true;
            }
        }
        player.jumpKeyWasPressed = true;
    } else {
        player.jumpKeyWasPressed = false;
    }

    // Apply gravity
    player.velocityY += game.gravity;

    // Update position
    player.x += player.velocityX;
    player.y += player.velocityY;

    // Check platform collisions
    player.onGround = false;
    platforms.forEach(platform => {
        if (checkCollision(player, platform)) {
            // Landing on top of platform
            if (player.velocityY > 0 && player.y + player.height - player.velocityY <= platform.y) {
                player.y = platform.y - player.height;
                player.velocityY = 0;
                player.onGround = true;
                player.hasJumped = false; // Reset double jump when landing
            }
            // Hitting bottom of platform
            else if (player.velocityY < 0 && player.y - player.velocityY >= platform.y + platform.height) {
                player.y = platform.y + platform.height;
                player.velocityY = 0;
            }
            // Side collisions
            else {
                if (player.velocityX > 0) {
                    player.x = platform.x - player.width;
                } else if (player.velocityX < 0) {
                    player.x = platform.x + platform.width;
                }
                player.velocityX = 0;
            }
        }
    });

    // Keep player in bounds
    if (player.x < 0) player.x = 0;
    if (player.x + player.width > canvas.width) player.x = canvas.width - player.width;
    if (player.y > canvas.height) {
        player.y = 100;
        player.health -= 20;
    }

    // Check obstacle collisions
    obstacles.forEach(obstacle => {
        if (checkCollision(player, obstacle)) {
            player.health -= obstacle.damage * 0.1; // Damage over time while touching
            // Knockback
            if (player.x < obstacle.x) {
                player.velocityX = -3;
            } else {
                player.velocityX = 3;
            }
        }
    });

    // Attack handling
    if (player.attacking) {
        player.attackDuration--;
        if (player.attackDuration <= 0) {
            player.attacking = false;
            player.attackDuration = 15;
        }
    }
    if (player.attackCooldown > 0) {
        player.attackCooldown--;
    }

    // Countdown dash-slash window
    if (player.dashSlashWindow > 0) {
        player.dashSlashWindow--;
    }

    // Check attack collisions with enemies
    if (player.attacking) {
        // Dash-slash has extended range and bonus damage
        const attackRange = player.isDashSlash ? player.attackRange * 1.8 : player.attackRange;
        const attackDamage = player.isDashSlash ? player.damage * 1.5 : player.damage;

        const attackBox = {
            x: player.facingRight ? player.x + player.width : player.x - attackRange,
            y: player.y,
            width: attackRange,
            height: player.height
        };

        enemies.forEach((enemy, index) => {
            // Only hit each enemy once per attack swing
            if (checkCollision(attackBox, enemy) && enemy.health > 0 && !player.hitEnemies.includes(index)) {
                player.hitEnemies.push(index); // Mark this enemy as hit
                enemy.health -= attackDamage;
                enemy.velocityX = player.facingRight ? 10 : -10; // Stronger knockback for dash-slash
                if (enemy.health <= 0) {
                    game.score += 100;
                    game.coins += 10; // Award coins for killing enemies

                    // Lifesteal effect
                    if (player.lifestealAmount > 0) {
                        player.health = Math.min(player.maxHealth, player.health + player.lifestealAmount);
                    }

                    // Enemy will be removed by filter at end of updateEnemies()
                }
            }
        });
    }
}

// Check if level is complete
function checkLevelComplete() {
    if (game.levelCompleting) return; // Prevent multiple triggers

    // Level is complete when all enemies are killed (array is empty after cleanup)
    // and there were enemies to begin with
    if (enemies.length === 0 && game.initialEnemyCount > 0) {
        game.levelCompleting = true; // Lock level completion
        game.level++;
        game.score += 500; // Bonus for completing level
        game.coins += 50; // Bonus coins for completing level
        saveData(); // Save progress

        setTimeout(() => {
            loadLevel();
            game.levelCompleting = false; // Unlock for next level
        }, 1000);
    }
}

// Enemy update
function updateEnemies() {
    enemies.forEach(enemy => {
        if (enemy.health <= 0) return;

        // Calculate distance to player
        const distanceToPlayer = Math.abs(player.x - enemy.x);
        const verticalDistance = player.y - enemy.y;
        const isPlayerNearby = distanceToPlayer < enemy.aggroRange;

        // Check if there's a platform between enemy and player
        let platformBlocking = false;
        if (verticalDistance > 50) { // Player is below enemy
            // Check if enemy is standing on a platform that blocks the path
            platforms.forEach(platform => {
                if (enemy.y + enemy.height <= platform.y + 5 &&
                    enemy.y + enemy.height >= platform.y - 5) {
                    // Enemy is on this platform
                    const minX = Math.min(enemy.x, player.x);
                    const maxX = Math.max(enemy.x, player.x);
                    if (platform.x < maxX && platform.x + platform.width > minX) {
                        platformBlocking = true;
                    }
                }
            });
        }

        // AI behavior
        if (isPlayerNearby && !platformBlocking) {
            // Chase player with offset to prevent stacking
            const targetX = player.x + enemy.chaseOffset;
            const baseSpeed = (1.5 + game.level * 0.3) * enemy.speedVariation;

            // Stop moving when in attack range to prevent overlap
            const minDistance = 40; // Minimum distance to maintain from target

            // Only move if not in attack range and not at target position
            if (distanceToPlayer > enemy.attackRange && Math.abs(targetX - enemy.x) > minDistance) {
                if (targetX < enemy.x) {
                    enemy.velocityX = -baseSpeed;
                } else {
                    enemy.velocityX = baseSpeed;
                }
            } else {
                enemy.velocityX = 0; // Stop moving when in attack range or at target
            }

            // Jump if player is above (but check for platforms blocking the path)
            if (enemy.onGround && verticalDistance < -30) {
                // Check if there's a platform directly above that would block the jump
                let platformAbove = false;
                platforms.forEach(platform => {
                    // Check if platform is above enemy and in the way
                    if (platform.y < enemy.y && // Platform is above
                        platform.y > player.y && // Platform is between enemy and player
                        enemy.x + enemy.width > platform.x && // Enemy horizontally aligned with platform
                        enemy.x < platform.x + platform.width) {
                        platformAbove = true;
                    }
                });

                // Only jump if no platform is blocking
                if (!platformAbove) {
                    enemy.velocityY = -enemy.jumpPower;
                    enemy.onGround = false;
                }
            }

            // Attack if in range
            if (distanceToPlayer < enemy.attackRange && Math.abs(verticalDistance) < 30 && enemy.attackCooldown <= 0) {
                enemy.attacking = true;
                enemy.attackDuration = 15; // Reset attack duration
                enemy.attackCooldown = 60; // Cooldown frames

                // Store which direction to attack based on player position
                enemy.attackingRight = player.x > enemy.x;
            }
        } else {
            // Patrol movement
            const baseSpeed = (1.5 + game.level * 0.3) * enemy.speedVariation;
            if (enemy.x <= enemy.patrolStart) {
                enemy.velocityX = baseSpeed;
            } else if (enemy.x >= enemy.patrolEnd) {
                enemy.velocityX = -baseSpeed;
            }
        }

        // Movement
        enemy.x += enemy.velocityX;

        // Apply gravity
        enemy.velocityY += game.gravity;
        enemy.y += enemy.velocityY;

        // Platform collisions for enemies - handle all collision types
        enemy.onGround = false;
        platforms.forEach(platform => {
            if (checkCollision(enemy, platform)) {
                // Landing on top of platform
                if (enemy.velocityY > 0 && enemy.y + enemy.height - enemy.velocityY <= platform.y) {
                    enemy.y = platform.y - enemy.height;
                    enemy.velocityY = 0;
                    enemy.onGround = true;
                }
                // Hitting bottom of platform
                else if (enemy.velocityY < 0 && enemy.y - enemy.velocityY >= platform.y + platform.height) {
                    enemy.y = platform.y + platform.height;
                    enemy.velocityY = 0;
                }
                // Side collisions
                else {
                    if (enemy.velocityX > 0) {
                        enemy.x = platform.x - enemy.width;
                    } else if (enemy.velocityX < 0) {
                        enemy.x = platform.x + platform.width;
                    }
                    enemy.velocityX = -enemy.velocityX; // Bounce back
                }
            }
        });

        // Attack handling
        if (enemy.attacking) {
            enemy.attackDuration--;

            // Deal damage if player is in attack range
            // Use stored attack direction, not current velocity
            const attackingRight = enemy.attackingRight !== undefined ? enemy.attackingRight : enemy.velocityX > 0;
            const attackBox = {
                x: attackingRight ? enemy.x + enemy.width : enemy.x - enemy.attackRange,
                y: enemy.y,
                width: enemy.attackRange,
                height: enemy.height
            };

            if (checkCollision(player, attackBox) && enemy.attackDuration === 14) {
                // Deal damage only once per attack (at the start)
                player.health -= enemy.damage;
                // Strong knockback
                if (player.x < enemy.x) {
                    player.velocityX = -8;
                } else {
                    player.velocityX = 8;
                }
            }

            if (enemy.attackDuration <= 0) {
                enemy.attacking = false;
                enemy.attackDuration = 15;
            }
        }

        if (enemy.attackCooldown > 0) {
            enemy.attackCooldown--;
        }

        // Prevent enemy from overlapping with player
        if (checkCollision(player, enemy) && enemy.health > 0) {
            // Push enemy away from player to prevent overlap
            const overlapX = (player.x + player.width / 2) - (enemy.x + enemy.width / 2);
            const pushDistance = 3;

            if (overlapX > 0) {
                // Player is to the right, push enemy left
                enemy.x -= pushDistance;
            } else {
                // Player is to the left, push enemy right
                enemy.x += pushDistance;
            }
        }

        // Check obstacle collisions (spikes damage enemies too)
        obstacles.forEach(obstacle => {
            if (checkCollision(enemy, obstacle)) {
                enemy.health -= obstacle.damage * 0.15; // Damage over time while touching
                // Knockback
                if (enemy.x < obstacle.x) {
                    enemy.velocityX = -3;
                } else {
                    enemy.velocityX = 3;
                }
            }
        });

        // Keep enemies within screen bounds
        if (enemy.x < 0) {
            enemy.x = 0;
            enemy.velocityX = Math.abs(enemy.velocityX);
        }
        if (enemy.x + enemy.width > canvas.width) {
            enemy.x = canvas.width - enemy.width;
            enemy.velocityX = -Math.abs(enemy.velocityX);
        }
        if (enemy.y > canvas.height) {
            // Respawn on a random platform if they fall off
            const platformIndex = Math.floor(Math.random() * (platforms.length - 1)) + 1;
            const platform = platforms[platformIndex];
            enemy.x = platform.x + platform.width / 2;
            enemy.y = platform.y - enemy.height;
            enemy.velocityY = 0;
        }
    });

    // Enemy-to-enemy spacing to prevent complete stacking
    enemies.forEach((enemy1, i) => {
        enemies.forEach((enemy2, j) => {
            if (i !== j && enemy1.health > 0 && enemy2.health > 0) {
                const dx = enemy2.x - enemy1.x;
                const dy = enemy2.y - enemy1.y;
                const distance = Math.sqrt(dx * dx + dy * dy);
                const minDistance = 40; // Minimum distance between enemies

                if (distance < minDistance && distance > 0) {
                    // Push enemies apart slightly
                    const pushForce = (minDistance - distance) * 0.1;
                    const angle = Math.atan2(dy, dx);
                    enemy1.x -= Math.cos(angle) * pushForce;
                    enemy2.x += Math.cos(angle) * pushForce;
                }
            }
        });
    });

    // Clean up dead enemies (from spikes or other sources)
    enemies = enemies.filter(enemy => enemy.health > 0);
}

// Update and draw dash trails
function updateDashTrails() {
    dashTrails = dashTrails.filter(trail => {
        trail.life--;
        trail.opacity -= 0.04;
        return trail.life > 0;
    });
}

function drawDashTrails() {
    dashTrails.forEach(trail => {
        ctx.save();
        ctx.globalAlpha = trail.opacity;

        const scale = 0.8;
        const baseX = trail.x + trail.width / 2;
        const baseY = trail.y + trail.height / 2;

        ctx.translate(baseX, baseY);
        ctx.scale(scale, scale);
        ctx.translate(-25, -25);

        // Draw simplified blob shape
        ctx.beginPath();
        ctx.moveTo(6, 44);
        ctx.bezierCurveTo(3, 46, 1, 50, 2, 53);
        ctx.bezierCurveTo(6, 55, 12, 56, 18, 56);
        ctx.bezierCurveTo(24, 56, 30, 56, 36, 55);
        ctx.bezierCurveTo(42, 54, 47, 51, 49, 47);
        ctx.bezierCurveTo(50, 42, 51, 36, 51, 30);
        ctx.bezierCurveTo(51, 24, 50, 18, 48, 13);
        ctx.bezierCurveTo(46, 9, 42, 6, 37, 4);
        ctx.bezierCurveTo(32, 3, 27, 3, 22, 4);
        ctx.bezierCurveTo(17, 5, 13, 8, 10, 12);
        ctx.bezierCurveTo(7, 17, 5, 23, 4, 29);
        ctx.bezierCurveTo(4, 35, 5, 40, 6, 44);
        ctx.closePath();

        ctx.fillStyle = '#66b3ff';
        ctx.fill();

        ctx.restore();
    });
}

// Draw player
function drawPlayer() {
    ctx.save();

    // Scale factor for the blob
    const scale = 0.8;
    const baseX = player.x + player.width / 2;
    const baseY = player.y + player.height / 2;

    ctx.translate(baseX, baseY);
    ctx.scale(scale, scale);
    ctx.translate(-25, -25); // Center the 50x50 blob

    // Draw simple organic blob with wide bottom
    ctx.beginPath();

    // Starting from bottom left
    ctx.moveTo(6, 44);

    // Bottom left - wider curve
    ctx.bezierCurveTo(3, 46, 1, 50, 2, 53);

    // Bottom left side - wider base
    ctx.bezierCurveTo(6, 55, 12, 56, 18, 56);

    // Bottom middle - wider flat section
    ctx.bezierCurveTo(24, 56, 30, 56, 36, 55);

    // Bottom right side - wider base
    ctx.bezierCurveTo(42, 54, 47, 51, 49, 47);

    // Right lower - going up
    ctx.bezierCurveTo(50, 42, 51, 36, 51, 30);

    // Right side - smooth curve
    ctx.bezierCurveTo(51, 24, 50, 18, 48, 13);

    // Upper right - smooth bump
    ctx.bezierCurveTo(46, 9, 42, 6, 37, 4);

    // Top - smooth dome
    ctx.bezierCurveTo(32, 3, 27, 3, 22, 4);

    // Top left - curve down
    ctx.bezierCurveTo(17, 5, 13, 8, 10, 12);

    // Upper left - smooth curve
    ctx.bezierCurveTo(7, 17, 5, 23, 4, 29);

    // Left side - smooth curve down
    ctx.bezierCurveTo(4, 35, 5, 40, 6, 44);

    ctx.closePath();

    // Fill with selected color (or blue if dashing)
    if (player.dashing) {
        ctx.fillStyle = '#66b3ff'; // Blue tint when dashing
    } else {
        ctx.fillStyle = customization.blobColors[customization.selectedColorIndex];
    }
    ctx.fill();

    // Thick black outline
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 5;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke();

    // Dash trail effect
    if (player.dashing) {
        ctx.strokeStyle = 'rgba(102, 179, 255, 0.6)';
        ctx.lineWidth = 8;
        ctx.stroke();
    }

    // Draw googly eyes - positioned in blob
    const leftEyeX = 20;
    const leftEyeY = 20;
    const rightEyeX = 32;
    const rightEyeY = 20;
    const eyeRadius = 8;

    // Left eye background (light purple/gray)
    ctx.beginPath();
    ctx.arc(leftEyeX, leftEyeY, eyeRadius, 0, Math.PI * 2);
    ctx.fillStyle = '#d8d8e8';
    ctx.fill();

    // Right eye background
    ctx.beginPath();
    ctx.arc(rightEyeX, rightEyeY, eyeRadius, 0, Math.PI * 2);
    ctx.fillStyle = '#d8d8e8';
    ctx.fill();

    // Pupils (move based on direction and movement)
    const pupilRadius = 5;
    const pupilOffsetX = player.facingRight ? 2 : -2;
    const pupilOffsetY = player.velocityY < 0 ? -1 : (player.velocityY > 2 ? 1 : 0);

    // Left pupil
    ctx.beginPath();
    ctx.arc(leftEyeX + pupilOffsetX, leftEyeY + pupilOffsetY, pupilRadius, 0, Math.PI * 2);
    ctx.fillStyle = customization.eyeColors[customization.selectedEyeIndex];
    ctx.fill();

    // Right pupil
    ctx.beginPath();
    ctx.arc(rightEyeX + pupilOffsetX, rightEyeY + pupilOffsetY, pupilRadius, 0, Math.PI * 2);
    ctx.fillStyle = customization.eyeColors[customization.selectedEyeIndex];
    ctx.fill();

    // Draw outfit
    drawOutfit(customization.outfits[customization.selectedOutfitIndex]);

    // Draw sword - always visible
    ctx.save();

    // Sword position and angle
    let swordAngle, swordX, swordY;

    if (player.attacking) {
        // Sword swing - rotates down from upward position
        const swingProgress = (15 - player.attackDuration) / 15; // 0 to 1
        swordAngle = player.facingRight ?
            -Math.PI / 1.8 + swingProgress * Math.PI / 1.2 + Math.PI : // Right: rotated 180°
            Math.PI / 1.8 - swingProgress * Math.PI / 1.2 + Math.PI;   // Left: rotated 180°
        swordX = player.facingRight ? 35 : 15;
        swordY = 42; // Handle at bottom of blob
    } else {
        // Idle position - sword held upward/away (rotated 180°)
        swordAngle = player.facingRight ? -Math.PI / 1.8 + Math.PI : Math.PI / 1.8 + Math.PI;
        swordX = player.facingRight ? 35 : 15; // Centered horizontally
        swordY = 42; // Handle at bottom of blob
    }

    ctx.translate(swordX, swordY);
    ctx.rotate(swordAngle);

    // Sword blade
    ctx.fillStyle = '#c0c0c0';
    ctx.fillRect(-3, -30, 6, 35);

    // Sword edge highlight
    ctx.fillStyle = '#e8e8e8';
    ctx.fillRect(-2, -30, 2, 35);

    // Sword handle
    ctx.fillStyle = '#8b4513';
    ctx.fillRect(-4, 5, 8, 12);

    // Sword guard
    ctx.fillStyle = '#ffd700';
    ctx.fillRect(-8, 3, 16, 4);

    // Sword pommel
    ctx.beginPath();
    ctx.arc(0, 19, 4, 0, Math.PI * 2);
    ctx.fillStyle = '#ffa500';
    ctx.fill();

    ctx.restore();

    ctx.restore();

    // Draw slash effect when attacking
    if (player.attacking) {
        const swingProgress = (15 - player.attackDuration) / 15; // 0 to 1
        const slashOpacity = Math.sin(swingProgress * Math.PI) * 0.7; // Fades in and out

        ctx.save();
        ctx.globalAlpha = slashOpacity;

        // Slash arc
        const slashCenterX = player.facingRight ? player.x + player.width : player.x;
        const slashCenterY = player.y + player.height / 2;

        // Dash-slash has extended range and golden color
        const slashRange = player.isDashSlash ? player.attackRange * 1.8 : player.attackRange;
        const outerColor = player.isDashSlash ? '#FFD700' : '#ffffff'; // Gold or white
        const innerColor = player.isDashSlash ? '#FFA500' : '#66b3ff'; // Orange or blue

        // Draw the slash arc showing the attack range
        ctx.strokeStyle = outerColor;
        ctx.lineWidth = player.isDashSlash ? 12 : 8; // Thicker for dash-slash
        ctx.lineCap = 'round';

        if (player.facingRight) {
            ctx.beginPath();
            ctx.arc(slashCenterX, slashCenterY, slashRange,
                    -Math.PI / 3 + swingProgress * Math.PI / 3,
                    Math.PI / 3 - swingProgress * Math.PI / 3, false);
            ctx.stroke();

            // Inner glow
            ctx.strokeStyle = innerColor;
            ctx.lineWidth = player.isDashSlash ? 6 : 4;
            ctx.beginPath();
            ctx.arc(slashCenterX, slashCenterY, slashRange,
                    -Math.PI / 3 + swingProgress * Math.PI / 3,
                    Math.PI / 3 - swingProgress * Math.PI / 3, false);
            ctx.stroke();

            // Extra golden particles for dash-slash
            if (player.isDashSlash) {
                ctx.fillStyle = '#FFD700';
                for (let i = 0; i < 5; i++) {
                    const particleAngle = -Math.PI / 3 + (Math.PI * 2/3) * (i / 5) + swingProgress * 0.3;
                    const particleX = slashCenterX + Math.cos(particleAngle) * slashRange;
                    const particleY = slashCenterY + Math.sin(particleAngle) * slashRange;
                    ctx.globalAlpha = slashOpacity * (1 - i * 0.15);
                    ctx.beginPath();
                    ctx.arc(particleX, particleY, 4, 0, Math.PI * 2);
                    ctx.fill();
                }
                ctx.globalAlpha = slashOpacity;
            }
        } else {
            ctx.beginPath();
            ctx.arc(slashCenterX, slashCenterY, slashRange,
                    Math.PI * 2/3 + swingProgress * Math.PI / 3,
                    Math.PI * 4/3 - swingProgress * Math.PI / 3, false);
            ctx.stroke();

            // Inner glow
            ctx.strokeStyle = innerColor;
            ctx.lineWidth = player.isDashSlash ? 6 : 4;
            ctx.beginPath();
            ctx.arc(slashCenterX, slashCenterY, slashRange,
                    Math.PI * 2/3 + swingProgress * Math.PI / 3,
                    Math.PI * 4/3 - swingProgress * Math.PI / 3, false);
            ctx.stroke();

            // Extra golden particles for dash-slash
            if (player.isDashSlash) {
                ctx.fillStyle = '#FFD700';
                for (let i = 0; i < 5; i++) {
                    const particleAngle = Math.PI * 2/3 + (Math.PI * 2/3) * (i / 5) + swingProgress * 0.3;
                    const particleX = slashCenterX + Math.cos(particleAngle) * slashRange;
                    const particleY = slashCenterY + Math.sin(particleAngle) * slashRange;
                    ctx.globalAlpha = slashOpacity * (1 - i * 0.15);
                    ctx.beginPath();
                    ctx.arc(particleX, particleY, 4, 0, Math.PI * 2);
                    ctx.fill();
                }
                ctx.globalAlpha = slashOpacity;
            }
        }

        ctx.restore();
    }

    // Health bar at top of screen
    const healthBarWidth = 200;
    const healthBarHeight = 20;
    const healthBarX = (canvas.width - healthBarWidth) / 2; // Center horizontally
    const healthBarY = 10; // 10 pixels from top

    // Health bar background
    ctx.fillStyle = '#333';
    ctx.fillRect(healthBarX, healthBarY, healthBarWidth, healthBarHeight);

    // Health bar fill
    ctx.fillStyle = '#53d769';
    ctx.fillRect(healthBarX, healthBarY, (player.health / player.maxHealth) * healthBarWidth, healthBarHeight);

    // Health bar border
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.strokeRect(healthBarX, healthBarY, healthBarWidth, healthBarHeight);

    // Health text
    ctx.fillStyle = '#fff';
    ctx.font = '14px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(`${Math.ceil(player.health)} / ${player.maxHealth}`, canvas.width / 2, healthBarY + 15);
}

// Draw platforms
function drawPlatforms() {
    platforms.forEach(platform => {
        ctx.fillStyle = platform.color;
        ctx.fillRect(platform.x, platform.y, platform.width, platform.height);

        // Platform highlight
        ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.fillRect(platform.x, platform.y, platform.width, 3);
    });
}

// Draw obstacles
function drawObstacles() {
    obstacles.forEach(obstacle => {
        if (obstacle.type === 'spike') {
            // Draw spike triangles
            ctx.fillStyle = obstacle.color;
            const spikeWidth = obstacle.width / 3;
            for (let i = 0; i < 3; i++) {
                ctx.beginPath();
                const baseX = obstacle.x + i * spikeWidth;
                ctx.moveTo(baseX, obstacle.y + obstacle.height);
                ctx.lineTo(baseX + spikeWidth / 2, obstacle.y);
                ctx.lineTo(baseX + spikeWidth, obstacle.y + obstacle.height);
                ctx.closePath();
                ctx.fill();
            }

            // Dark outline
            ctx.strokeStyle = '#c92a2a';
            ctx.lineWidth = 2;
            for (let i = 0; i < 3; i++) {
                ctx.beginPath();
                const baseX = obstacle.x + i * spikeWidth;
                ctx.moveTo(baseX, obstacle.y + obstacle.height);
                ctx.lineTo(baseX + spikeWidth / 2, obstacle.y);
                ctx.lineTo(baseX + spikeWidth, obstacle.y + obstacle.height);
                ctx.closePath();
                ctx.stroke();
            }
        }
    });
}

// Draw enemies
function drawEnemies() {
    enemies.forEach(enemy => {
        if (enemy.health <= 0) {
            // Death animation - fading green blob
            ctx.save();
            ctx.globalAlpha = 0.3;

            const baseX = enemy.x + enemy.width / 2;
            const baseY = enemy.y + enemy.height / 2;
            const scale = 0.7;

            ctx.translate(baseX, baseY);
            ctx.scale(scale, scale);
            ctx.translate(-25, -25);

            drawBlobShape('#53d769');

            ctx.restore();
            return;
        }

        ctx.save();

        // Position and scale for blob
        const baseX = enemy.x + enemy.width / 2;
        const baseY = enemy.y + enemy.height / 2;
        const scale = 0.7;

        ctx.translate(baseX, baseY);
        ctx.scale(scale, scale);
        ctx.translate(-25, -25);

        // Draw blob body shape with green color
        drawBlobShape('#53d769');

        // Eye backgrounds
        const leftEyeX = 20;
        const leftEyeY = 20;
        const rightEyeX = 32;
        const rightEyeY = 20;
        const eyeRadius = 7;

        ctx.beginPath();
        ctx.arc(leftEyeX, leftEyeY, eyeRadius, 0, Math.PI * 2);
        ctx.fillStyle = '#d8d8e8';
        ctx.fill();

        ctx.beginPath();
        ctx.arc(rightEyeX, rightEyeY, eyeRadius, 0, Math.PI * 2);
        ctx.fillStyle = '#d8d8e8';
        ctx.fill();

        // Red pupils with movement
        const pupilRadius = 4;
        const pupilOffsetX = enemy.velocityX > 0 ? 2 : (enemy.velocityX < 0 ? -2 : 0);
        const pupilOffsetY = enemy.velocityY < 0 ? -1 : (enemy.velocityY > 2 ? 1 : 0);

        ctx.beginPath();
        ctx.arc(leftEyeX + pupilOffsetX, leftEyeY + pupilOffsetY, pupilRadius, 0, Math.PI * 2);
        ctx.fillStyle = '#ff0000'; // Red pupils
        ctx.fill();

        ctx.beginPath();
        ctx.arc(rightEyeX + pupilOffsetX, rightEyeY + pupilOffsetY, pupilRadius, 0, Math.PI * 2);
        ctx.fillStyle = '#ff0000'; // Red pupils
        ctx.fill();

        ctx.restore();

        // Draw laser weapon
        ctx.save();

        // Use attack direction when attacking, otherwise use velocity direction
        const facingRight = enemy.attacking && enemy.attackingRight !== undefined
            ? enemy.attackingRight
            : enemy.velocityX >= 0;

        const laserY = enemy.y + enemy.height / 2;
        const laserStartX = facingRight ? enemy.x + enemy.width : enemy.x;

        // Laser is only visible when attacking
        if (enemy.attacking) {
            const attackProgress = (15 - enemy.attackDuration) / 15; // 0 to 1

            // Charging phase (first 40% of attack)
            if (attackProgress < 0.4) {
                const chargeProgress = attackProgress / 0.4;

                // Small charging orb at enemy position
                ctx.fillStyle = `rgba(255, 0, 0, ${chargeProgress * 0.8})`;
                ctx.shadowColor = '#ff0000';
                ctx.shadowBlur = 10 * chargeProgress;

                ctx.beginPath();
                ctx.arc(laserStartX, laserY, 3 + chargeProgress * 2, 0, Math.PI * 2);
                ctx.fill();

                ctx.shadowBlur = 0;
            }
            // Firing phase (last 60% of attack)
            else {
                const fireProgress = (attackProgress - 0.4) / 0.6;
                const laserOpacity = 1 - fireProgress * 0.5; // Fade out slightly

                // Calculate laser length (extends to attack range)
                const laserLength = enemy.attackRange * (0.5 + fireProgress * 0.5); // Grows quickly
                const laserEndX = facingRight
                    ? laserStartX + laserLength
                    : laserStartX - laserLength;

                // Outer glow
                ctx.strokeStyle = `rgba(255, 100, 100, ${laserOpacity * 0.4})`;
                ctx.lineWidth = 8;
                ctx.lineCap = 'round';
                ctx.shadowColor = '#ff0000';
                ctx.shadowBlur = 15;

                ctx.beginPath();
                ctx.moveTo(laserStartX, laserY);
                ctx.lineTo(laserEndX, laserY);
                ctx.stroke();

                // Inner bright beam
                ctx.strokeStyle = `rgba(255, 50, 50, ${laserOpacity * 0.8})`;
                ctx.lineWidth = 4;
                ctx.shadowBlur = 8;

                ctx.beginPath();
                ctx.moveTo(laserStartX, laserY);
                ctx.lineTo(laserEndX, laserY);
                ctx.stroke();

                // Core beam
                ctx.strokeStyle = `rgba(255, 255, 255, ${laserOpacity})`;
                ctx.lineWidth = 2;
                ctx.shadowBlur = 4;

                ctx.beginPath();
                ctx.moveTo(laserStartX, laserY);
                ctx.lineTo(laserEndX, laserY);
                ctx.stroke();

                // Laser tip flash
                ctx.fillStyle = `rgba(255, 255, 255, ${laserOpacity * 0.9})`;
                ctx.shadowColor = '#ffffff';
                ctx.shadowBlur = 10;

                ctx.beginPath();
                ctx.arc(laserEndX, laserY, 3, 0, Math.PI * 2);
                ctx.fill();

                ctx.shadowBlur = 0;
            }
        } else {
            // Show small idle laser emitter
            ctx.fillStyle = '#ff3333';
            ctx.beginPath();
            ctx.arc(laserStartX, laserY, 2, 0, Math.PI * 2);
            ctx.fill();

            // Tiny glow
            ctx.fillStyle = 'rgba(255, 0, 0, 0.3)';
            ctx.beginPath();
            ctx.arc(laserStartX, laserY, 4, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.restore();

        // Health bar
        ctx.fillStyle = '#333';
        ctx.fillRect(enemy.x, enemy.y - 8, enemy.width, 4);
        ctx.fillStyle = '#e74c3c';
        ctx.fillRect(enemy.x, enemy.y - 8, (enemy.health / enemy.maxHealth) * enemy.width, 4);
    });
}

// Helper function to draw blob shape
function drawBlobShape(color) {
    ctx.beginPath();
    ctx.moveTo(6, 44);
    ctx.bezierCurveTo(3, 46, 1, 50, 2, 53);
    ctx.bezierCurveTo(6, 55, 12, 56, 18, 56);
    ctx.bezierCurveTo(24, 56, 30, 56, 36, 55);
    ctx.bezierCurveTo(42, 54, 47, 51, 49, 47);
    ctx.bezierCurveTo(50, 42, 51, 36, 51, 30);
    ctx.bezierCurveTo(51, 24, 50, 18, 48, 13);
    ctx.bezierCurveTo(46, 9, 42, 6, 37, 4);
    ctx.bezierCurveTo(32, 3, 27, 3, 22, 4);
    ctx.bezierCurveTo(17, 5, 13, 8, 10, 12);
    ctx.bezierCurveTo(7, 17, 5, 23, 4, 29);
    ctx.bezierCurveTo(4, 35, 5, 40, 6, 44);
    ctx.closePath();

    ctx.fillStyle = color;
    ctx.fill();

    ctx.strokeStyle = '#000';
    ctx.lineWidth = 5;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke();
}

// Update UI
function updateUI() {
    document.getElementById('health').textContent = `Health: ${Math.max(0, Math.floor(player.health))} / ${player.maxHealth}`;
    document.getElementById('score').textContent = `Score: ${game.score}`;
    document.getElementById('level').textContent = `Level: ${game.level}`;
    document.getElementById('coins').textContent = `💰 Coins: ${game.coins}`;

    if (player.health <= 0 && game.state !== 'gameover') {
        // Update high score
        if (game.score > game.highScore) {
            game.highScore = game.score;
        }
        saveData(); // Save high score and coins
        game.state = 'gameover';
    }
}

// Draw pause menu
function drawPauseMenu() {
    // Semi-transparent overlay
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Menu box - rounded
    ctx.fillStyle = '#16213e';
    roundRect(canvas.width / 2 - 200, 200, 400, 250, 20);
    ctx.fill();

    ctx.strokeStyle = '#53d769';
    ctx.lineWidth = 3;
    roundRect(canvas.width / 2 - 200, 200, 400, 250, 20);
    ctx.stroke();

    // Title
    ctx.fillStyle = '#eee';
    ctx.font = 'bold 48px Trebuchet MS, Century Gothic, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', canvas.width / 2, 260);

    // Menu options
    const options = ['Resume', 'Title Screen'];
    ctx.font = 'bold 32px Trebuchet MS, Century Gothic, sans-serif';

    options.forEach((option, index) => {
        const y = 330 + index * 60;
        const isSelected = game.pauseMenuSelection === index;

        // Highlight selected option - rounded
        if (isSelected) {
            ctx.fillStyle = '#53d769';
            roundRect(canvas.width / 2 - 150, y - 35, 300, 50, 10);
            ctx.fill();
        }

        // Draw option text
        ctx.fillStyle = isSelected ? '#000' : '#eee';
        ctx.fillText(option, canvas.width / 2, y);
    });

    // Controls hint
    ctx.font = '16px Trebuchet MS, Century Gothic, sans-serif';
    ctx.fillStyle = '#888';
    ctx.fillText('Click options, use W/S to navigate, SPACE/ENTER to select, or ESC to resume', canvas.width / 2, 480);
}

// Draw game over screen
function drawGameOver() {
    // Dark overlay
    ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Title with glow effect
    ctx.shadowColor = '#ff4444';
    ctx.shadowBlur = 20;
    ctx.fillStyle = '#ff6666';
    ctx.font = 'bold 72px Trebuchet MS, Century Gothic, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('GAME OVER', canvas.width / 2, canvas.height / 2 - 80);
    ctx.shadowBlur = 0;

    // Stats
    ctx.fillStyle = '#fff';
    ctx.font = '28px Trebuchet MS, Century Gothic, sans-serif';
    ctx.fillText(`Final Score: ${game.score}`, canvas.width / 2, canvas.height / 2 - 10);

    // High score indicator
    if (game.score === game.highScore && game.score > 0) {
        ctx.fillStyle = '#ffd700';
        ctx.font = 'italic 20px Trebuchet MS, Century Gothic, sans-serif';
        ctx.fillText('NEW HIGH SCORE!', canvas.width / 2, canvas.height / 2 + 20);
    } else {
        ctx.fillStyle = '#aaa';
        ctx.font = '22px Trebuchet MS, Century Gothic, sans-serif';
        ctx.fillText(`High Score: ${game.highScore}`, canvas.width / 2, canvas.height / 2 + 20);
    }

    ctx.fillStyle = '#fff';
    ctx.font = '28px Trebuchet MS, Century Gothic, sans-serif';
    ctx.fillText(`Reached Level: ${game.level}`, canvas.width / 2, canvas.height / 2 + 55);

    // Coins display
    ctx.fillStyle = '#ffd700';
    ctx.fillText(`💰 Total Coins: ${game.coins}`, canvas.width / 2, canvas.height / 2 + 90);

    // Play Again button
    const buttonWidth = 240;
    const buttonHeight = 70;
    const buttonX = canvas.width / 2;
    const buttonY = canvas.height / 2 + 160;

    ctx.shadowColor = '#53d769';
    ctx.shadowBlur = 15;
    ctx.fillStyle = 'rgba(83, 215, 105, 0.3)';
    roundRect(buttonX - buttonWidth / 2, buttonY - buttonHeight / 2, buttonWidth, buttonHeight, 20);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.strokeStyle = '#53d769';
    ctx.lineWidth = 4;
    roundRect(buttonX - buttonWidth / 2, buttonY - buttonHeight / 2, buttonWidth, buttonHeight, 20);
    ctx.stroke();

    ctx.font = 'bold 38px Trebuchet MS, Century Gothic, sans-serif';
    ctx.fillStyle = '#53d769';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PLAY AGAIN', buttonX, buttonY);
}

// Draw wardrobe screen
function drawWardrobe() {
    // Background gradient - matching title screen
    const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    gradient.addColorStop(0, '#0d1117');
    gradient.addColorStop(0.5, '#1a1a2e');
    gradient.addColorStop(1, '#0f3460');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Decorative circles
    ctx.globalAlpha = 0.1;
    ctx.fillStyle = '#66b3ff';
    ctx.beginPath();
    ctx.arc(100, 100, 60, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#53d769';
    ctx.beginPath();
    ctx.arc(700, 500, 80, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Title with glow
    ctx.shadowColor = '#66b3ff';
    ctx.shadowBlur = 20;
    ctx.fillStyle = '#eee';
    ctx.font = 'bold 64px Trebuchet MS, Century Gothic, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('WARDROBE', canvas.width / 2, 80);
    ctx.shadowBlur = 0;

    // Subtitle
    ctx.font = 'italic 22px Trebuchet MS, Century Gothic, sans-serif';
    ctx.fillStyle = '#888';
    ctx.fillText('Customize your blob', canvas.width / 2, 110);

    // Sidebar Menu
    const menuX = 80;
    const menuStartY = 150;
    const menuItems = [
        { name: 'COLOR', id: 'color' },
        { name: 'EYES', id: 'eyes' },
        { name: 'OUTFITS', id: 'outfits' }
    ];

    menuItems.forEach((item, index) => {
        const menuY = menuStartY + index * 80;
        const isSelected = customization.menuSection === item.id;

        // Menu item background
        if (isSelected) {
            ctx.shadowColor = '#66b3ff';
            ctx.shadowBlur = 15;
        }
        ctx.fillStyle = isSelected ? 'rgba(102, 179, 255, 0.3)' : 'rgba(102, 179, 255, 0.1)';
        roundRect(menuX - 50, menuY - 25, 120, 50, 12);
        ctx.fill();

        ctx.strokeStyle = isSelected ? '#66b3ff' : '#444';
        ctx.lineWidth = isSelected ? 4 : 2;
        roundRect(menuX - 50, menuY - 25, 120, 50, 12);
        ctx.stroke();
        ctx.shadowBlur = 0;

        // Menu text
        ctx.font = `bold ${isSelected ? 20 : 18}px Trebuchet MS, Century Gothic, sans-serif`;
        ctx.fillStyle = isSelected ? '#66b3ff' : '#888';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(item.name, menuX, menuY);
    });

    // Preview panel with rounded border
    ctx.fillStyle = 'rgba(102, 179, 255, 0.1)';
    roundRect(canvas.width / 2 - 100, 130, 200, 120, 15);
    ctx.fill();

    ctx.strokeStyle = '#66b3ff';
    ctx.lineWidth = 3;
    roundRect(canvas.width / 2 - 100, 130, 200, 120, 15);
    ctx.stroke();

    // Preview blob - actual blob shape
    ctx.save();
    const previewScale = 1.2;
    const previewX = canvas.width / 2;
    const previewY = 190;

    ctx.translate(previewX, previewY);
    ctx.scale(previewScale, previewScale);
    ctx.translate(-25, -25); // Center the 50x50 blob

    // Draw actual blob shape
    ctx.beginPath();

    // Starting from bottom left
    ctx.moveTo(6, 44);
    ctx.bezierCurveTo(3, 46, 1, 50, 2, 53);
    ctx.bezierCurveTo(6, 55, 12, 56, 18, 56);
    ctx.bezierCurveTo(24, 56, 30, 56, 36, 55);
    ctx.bezierCurveTo(42, 54, 47, 51, 49, 47);
    ctx.bezierCurveTo(50, 42, 51, 36, 51, 30);
    ctx.bezierCurveTo(51, 24, 50, 18, 48, 13);
    ctx.bezierCurveTo(46, 9, 42, 6, 37, 4);
    ctx.bezierCurveTo(32, 3, 27, 3, 22, 4);
    ctx.bezierCurveTo(17, 5, 13, 8, 10, 12);
    ctx.bezierCurveTo(7, 17, 5, 23, 4, 29);
    ctx.bezierCurveTo(4, 35, 5, 40, 6, 44);
    ctx.closePath();

    // Fill with selected color
    ctx.fillStyle = customization.blobColors[customization.selectedColorIndex];
    ctx.fill();

    // Thick black outline
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 5;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke();

    // Draw googly eyes
    const leftEyeX = 20;
    const leftEyeY = 20;
    const rightEyeX = 32;
    const rightEyeY = 20;
    const eyeRadius = 8;

    // Left eye background
    ctx.beginPath();
    ctx.arc(leftEyeX, leftEyeY, eyeRadius, 0, Math.PI * 2);
    ctx.fillStyle = '#d8d8e8';
    ctx.fill();

    // Right eye background
    ctx.beginPath();
    ctx.arc(rightEyeX, rightEyeY, eyeRadius, 0, Math.PI * 2);
    ctx.fillStyle = '#d8d8e8';
    ctx.fill();

    // Pupils
    const pupilRadius = 5;

    // Left pupil
    ctx.beginPath();
    ctx.arc(leftEyeX, leftEyeY, pupilRadius, 0, Math.PI * 2);
    ctx.fillStyle = customization.eyeColors[customization.selectedEyeIndex];
    ctx.fill();

    // Right pupil
    ctx.beginPath();
    ctx.arc(rightEyeX, rightEyeY, pupilRadius, 0, Math.PI * 2);
    ctx.fillStyle = customization.eyeColors[customization.selectedEyeIndex];
    ctx.fill();

    // Draw outfit on preview blob
    drawOutfit(customization.outfits[customization.selectedOutfitIndex]);

    ctx.restore();

    // Show content based on selected menu section
    ctx.textAlign = 'center';

    if (customization.menuSection === 'color') {
        // Section: Blob Color
        ctx.fillStyle = '#66b3ff';
        ctx.font = 'bold 28px Trebuchet MS, Century Gothic, sans-serif';
        ctx.fillText('BLOB COLOR', canvas.width / 2, 290);

        // Color selection - rounded boxes with glowing outlines in grid
        const colorBoxSize = 55;
        const spacing = 10;
        const cols = 6; // 6 colors per row
        const totalWidth = cols * colorBoxSize + (cols - 1) * spacing;
        const startX = canvas.width / 2 - totalWidth / 2;
        const startY = 310;

        // Set up clipping region
        ctx.save();
        const viewportY = startY;
        const viewportHeight = canvas.height - startY - 80;
        ctx.beginPath();
        ctx.rect(0, viewportY, canvas.width, viewportHeight);
        ctx.clip();

        customization.blobColors.forEach((color, index) => {
            const col = index % cols;
            const row = Math.floor(index / cols);
            const boxX = startX + col * (colorBoxSize + spacing);
            const boxY = startY + row * (colorBoxSize + spacing) - customization.colorScrollOffset;
            const isSelected = index === customization.selectedColorIndex;

            // Only draw if visible
            if (boxY + colorBoxSize < viewportY || boxY > viewportY + viewportHeight) {
                return;
            }

            // Fill
            ctx.fillStyle = color;
            roundRect(boxX, boxY, colorBoxSize, colorBoxSize, 12);
            ctx.fill();

            // Glowing outline - darker version
            ctx.shadowColor = color;
            ctx.globalAlpha = isSelected ? 0.6 : 0.4;
            ctx.shadowBlur = isSelected ? 15 : 8;
            ctx.strokeStyle = color;
            ctx.lineWidth = isSelected ? 5 : 3;
            roundRect(boxX, boxY, colorBoxSize, colorBoxSize, 12);
            ctx.stroke();
            ctx.globalAlpha = 1;

            // Extra green glow for selected (darker)
            if (isSelected) {
                ctx.shadowColor = '#53d769';
                ctx.globalAlpha = 0.5;
                ctx.shadowBlur = 18;
                ctx.strokeStyle = '#53d769';
                ctx.lineWidth = 6;
                roundRect(boxX, boxY, colorBoxSize, colorBoxSize, 12);
                ctx.stroke();
                ctx.globalAlpha = 1;
            }

            ctx.shadowBlur = 0;
        });

        ctx.restore();

        // Scroll indicators
        const rows = Math.ceil(customization.blobColors.length / cols);
        const contentHeight = rows * (colorBoxSize + spacing);
        const maxScroll = Math.max(0, contentHeight - viewportHeight);
        if (maxScroll > 0) {
            ctx.fillStyle = '#888';
            ctx.font = 'italic 14px Trebuchet MS, Century Gothic, sans-serif';
            ctx.textAlign = 'center';
            if (customization.colorScrollOffset < maxScroll) {
                ctx.fillText('↓ Scroll for more ↓', canvas.width / 2, canvas.height - 70);
            }
            if (customization.colorScrollOffset > 0) {
                ctx.fillText('↑ Scroll up ↑', canvas.width / 2, viewportY + 10);
            }
        }
    } else if (customization.menuSection === 'eyes') {
        // Section: Eye Color
        ctx.fillStyle = '#66b3ff';
        ctx.font = 'bold 28px Trebuchet MS, Century Gothic, sans-serif';
        ctx.fillText('EYE COLOR', canvas.width / 2, 290);

        // Eye color selection - rounded boxes with glowing outlines in grid
        const colorBoxSize = 55;
        const spacing = 10;
        const cols = 5; // 5 colors per row
        const totalWidth = cols * colorBoxSize + (cols - 1) * spacing;
        const startX = canvas.width / 2 - totalWidth / 2;
        const startY = 320;

        // Set up clipping region
        ctx.save();
        const viewportY = startY;
        const viewportHeight = canvas.height - startY - 80;
        ctx.beginPath();
        ctx.rect(0, viewportY, canvas.width, viewportHeight);
        ctx.clip();

        customization.eyeColors.forEach((color, index) => {
            const col = index % cols;
            const row = Math.floor(index / cols);
            const boxX = startX + col * (colorBoxSize + spacing);
            const boxY = startY + row * (colorBoxSize + spacing) - customization.eyeScrollOffset;
            const isSelected = index === customization.selectedEyeIndex;

            // Only draw if visible
            if (boxY + colorBoxSize < viewportY || boxY > viewportY + viewportHeight) {
                return;
            }

            // Draw eye preview in the box
            ctx.fillStyle = '#d8d8e8'; // Eye white background
            roundRect(boxX, boxY, colorBoxSize, colorBoxSize, 12);
            ctx.fill();

            // Draw pupil in center
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.arc(boxX + colorBoxSize / 2, boxY + colorBoxSize / 2, 18, 0, Math.PI * 2);
            ctx.fill();

            // Add white highlight to pupil
            ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
            ctx.beginPath();
            ctx.arc(boxX + colorBoxSize / 2 - 5, boxY + colorBoxSize / 2 - 5, 6, 0, Math.PI * 2);
            ctx.fill();

            // Glowing outline
            ctx.shadowColor = color;
            ctx.globalAlpha = isSelected ? 0.6 : 0.4;
            ctx.shadowBlur = isSelected ? 15 : 8;
            ctx.strokeStyle = color;
            ctx.lineWidth = isSelected ? 5 : 3;
            roundRect(boxX, boxY, colorBoxSize, colorBoxSize, 12);
            ctx.stroke();
            ctx.globalAlpha = 1;

            // Extra green glow for selected
            if (isSelected) {
                ctx.shadowColor = '#53d769';
                ctx.globalAlpha = 0.5;
                ctx.shadowBlur = 18;
                ctx.strokeStyle = '#53d769';
                ctx.lineWidth = 6;
                roundRect(boxX, boxY, colorBoxSize, colorBoxSize, 12);
                ctx.stroke();
                ctx.globalAlpha = 1;
            }

            ctx.shadowBlur = 0;
        });

        ctx.restore();

        // Scroll indicators
        const rows = Math.ceil(customization.eyeColors.length / cols);
        const contentHeight = rows * (colorBoxSize + spacing);
        const maxScroll = Math.max(0, contentHeight - viewportHeight);
        if (maxScroll > 0) {
            ctx.fillStyle = '#888';
            ctx.font = 'italic 14px Trebuchet MS, Century Gothic, sans-serif';
            ctx.textAlign = 'center';
            if (customization.eyeScrollOffset < maxScroll) {
                ctx.fillText('↓ Scroll for more ↓', canvas.width / 2, canvas.height - 70);
            }
            if (customization.eyeScrollOffset > 0) {
                ctx.fillText('↑ Scroll up ↑', canvas.width / 2, viewportY + 10);
            }
        }
    } else if (customization.menuSection === 'outfits') {
        // Section: Outfits
        ctx.fillStyle = '#66b3ff';
        ctx.font = 'bold 28px Trebuchet MS, Century Gothic, sans-serif';
        ctx.fillText('OUTFITS', canvas.width / 2, 290);

        // Outfit selection buttons - arranged in multiple rows with scrolling
        const cols = 5;
        const rows = Math.ceil(customization.outfits.length / cols);
        const buttonWidth = 75;
        const buttonHeight = 85;
        const spacing = 8;
        const totalWidth = cols * buttonWidth + (cols - 1) * spacing;
        const startX = canvas.width / 2 - totalWidth / 2;
        const startY = 315;

        // Set up clipping region for scrollable area
        ctx.save();
        const viewportY = startY;
        const viewportHeight = canvas.height - startY - 80; // Leave space for back button
        ctx.beginPath();
        ctx.rect(0, viewportY, canvas.width, viewportHeight);
        ctx.clip();

        customization.outfits.forEach((outfit, index) => {
            const col = index % cols;
            const row = Math.floor(index / cols);
            const buttonX = startX + col * (buttonWidth + spacing);
            const buttonY = startY + row * (buttonHeight + spacing) - customization.outfitScrollOffset;
            const isSelected = index === customization.selectedOutfitIndex;

            // Only draw if visible in viewport
            if (buttonY + buttonHeight < viewportY || buttonY > viewportY + viewportHeight) {
                return;
            }

            // Button background
            ctx.fillStyle = isSelected ? 'rgba(83, 215, 105, 0.3)' : 'rgba(102, 179, 255, 0.1)';
            roundRect(buttonX, buttonY, buttonWidth, buttonHeight, 12);
            ctx.fill();

            if (isSelected) {
                ctx.shadowColor = '#53d769';
                ctx.globalAlpha = 0.5;
                ctx.shadowBlur = 15;
            }
            ctx.strokeStyle = isSelected ? '#53d769' : '#444';
            ctx.lineWidth = isSelected ? 4 : 2;
            roundRect(buttonX, buttonY, buttonWidth, buttonHeight, 12);
            ctx.stroke();
            ctx.shadowBlur = 0;
            ctx.globalAlpha = 1;

            // Draw outfit icon
            ctx.save();
            ctx.translate(buttonX + buttonWidth / 2, buttonY + 25);
            ctx.scale(0.5, 0.5);
            ctx.translate(-25, -25);

            // Draw a small blob with the outfit
            ctx.beginPath();
            ctx.moveTo(6, 44);
            ctx.bezierCurveTo(3, 46, 1, 50, 2, 53);
            ctx.bezierCurveTo(6, 55, 12, 56, 18, 56);
            ctx.bezierCurveTo(24, 56, 30, 56, 36, 55);
            ctx.bezierCurveTo(42, 54, 47, 51, 49, 47);
            ctx.bezierCurveTo(50, 42, 51, 36, 51, 30);
            ctx.bezierCurveTo(51, 24, 50, 18, 48, 13);
            ctx.bezierCurveTo(46, 9, 42, 6, 37, 4);
            ctx.bezierCurveTo(32, 3, 27, 3, 22, 4);
            ctx.bezierCurveTo(17, 5, 13, 8, 10, 12);
            ctx.bezierCurveTo(7, 17, 5, 23, 4, 29);
            ctx.bezierCurveTo(4, 35, 5, 40, 6, 44);
            ctx.closePath();
            ctx.fillStyle = '#ccc';
            ctx.fill();
            ctx.strokeStyle = '#000';
            ctx.lineWidth = 3;
            ctx.stroke();

            // Draw the outfit on the mini blob
            drawOutfit(outfit);

            ctx.restore();

            // Outfit name below icon
            ctx.font = 'bold 11px Trebuchet MS, Century Gothic, sans-serif';
            ctx.fillStyle = isSelected ? '#53d769' : '#888';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(outfit, buttonX + buttonWidth / 2, buttonY + buttonHeight - 12);
        });

        ctx.restore(); // Restore context after clipping

        // Scroll indicator
        const contentHeight = rows * (buttonHeight + spacing);
        const maxScroll = Math.max(0, contentHeight - viewportHeight);
        if (maxScroll > 0) {
            // Draw scroll hint text
            ctx.fillStyle = '#888';
            ctx.font = 'italic 14px Trebuchet MS, Century Gothic, sans-serif';
            ctx.textAlign = 'center';
            if (customization.outfitScrollOffset < maxScroll) {
                ctx.fillText('↓ Scroll for more ↓', canvas.width / 2, canvas.height - 70);
            }
            if (customization.outfitScrollOffset > 0) {
                ctx.fillText('↑ Scroll up ↑', canvas.width / 2, viewportY + 10);
            }
        }
    }

    // Back button - bottom right corner
    const backButtonX = canvas.width - 110;
    const backButtonY = canvas.height - 40;
    const backButtonWidth = 100;
    const backButtonHeight = 50;

    ctx.shadowColor = '#53d769';
    ctx.shadowBlur = 15;
    ctx.fillStyle = 'rgba(83, 215, 105, 0.3)';
    roundRect(backButtonX - backButtonWidth / 2, backButtonY - backButtonHeight / 2, backButtonWidth, backButtonHeight, 12);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.strokeStyle = '#53d769';
    ctx.lineWidth = 3;
    roundRect(backButtonX - backButtonWidth / 2, backButtonY - backButtonHeight / 2, backButtonWidth, backButtonHeight, 12);
    ctx.stroke();

    ctx.font = 'bold 28px Trebuchet MS, Century Gothic, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#53d769';
    ctx.fillText('BACK', backButtonX, backButtonY);
}

// Draw shop screen
function drawShop() {
    // Background gradient - matching title screen
    const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    gradient.addColorStop(0, '#0d1117');
    gradient.addColorStop(0.5, '#1a1a2e');
    gradient.addColorStop(1, '#0f3460');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Title
    ctx.shadowColor = '#ffd700';
    ctx.shadowBlur = 20;
    ctx.fillStyle = '#ffd700';
    ctx.font = 'bold 64px Trebuchet MS, Century Gothic, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SHOP', canvas.width / 2, 80);
    ctx.shadowBlur = 0;

    // Coins display
    ctx.font = '24px Trebuchet MS, Century Gothic, sans-serif';
    ctx.fillStyle = '#ffd700';
    ctx.fillText(`💰 Coins: ${game.coins}`, canvas.width / 2, 120);

    // Menu sidebar
    const menuX = 80;
    const menuStartY = 180;
    const menuItems = [
        { id: 'weapons', label: 'WEAPONS', icon: '⚔️' },
        { id: 'upgrades', label: 'UPGRADES', icon: '💪' },
        { id: 'powers', label: 'POWERS', icon: '✨' }
    ];

    menuItems.forEach((item, index) => {
        const menuY = menuStartY + index * 80;
        const isSelected = shop.menuSection === item.id;

        if (isSelected) {
            ctx.fillStyle = 'rgba(255, 215, 0, 0.2)';
            roundRect(menuX - 60, menuY - 30, 140, 60, 10);
            ctx.fill();

            ctx.strokeStyle = '#ffd700';
            ctx.lineWidth = 3;
            roundRect(menuX - 60, menuY - 30, 140, 60, 10);
            ctx.stroke();
        }

        ctx.font = '32px Arial';
        ctx.textAlign = 'center';
        ctx.fillStyle = isSelected ? '#ffd700' : '#888';
        ctx.fillText(item.icon, menuX, menuY - 5);

        ctx.font = isSelected ? 'bold 16px Trebuchet MS, Century Gothic, sans-serif' : '14px Trebuchet MS, Century Gothic, sans-serif';
        ctx.fillText(item.label, menuX, menuY + 20);
    });

    // Draw items for selected category
    const items = shop.items[shop.menuSection];
    const startX = 250;
    const startY = 200;
    const itemWidth = 480;
    const itemHeight = 90;
    const spacing = 15;

    items.forEach((item, index) => {
        const itemY = startY + index * (itemHeight + spacing);
        const canAfford = game.coins >= item.cost;
        const isLocked = item.requires && !shop.items[Object.keys(shop.items).find(cat =>
            shop.items[cat].find(i => i.id === item.requires)
        )].find(i => i.id === item.requires)?.owned;

        // Item background
        if (item.owned) {
            ctx.fillStyle = 'rgba(83, 215, 105, 0.2)';
        } else if (isLocked) {
            ctx.fillStyle = 'rgba(100, 100, 100, 0.2)';
        } else if (canAfford) {
            ctx.fillStyle = 'rgba(255, 215, 0, 0.15)';
        } else {
            ctx.fillStyle = 'rgba(200, 200, 200, 0.1)';
        }
        roundRect(startX, itemY, itemWidth, itemHeight, 10);
        ctx.fill();

        // Item border
        if (item.owned) {
            ctx.strokeStyle = '#53d769';
        } else if (isLocked) {
            ctx.strokeStyle = '#666';
        } else if (canAfford) {
            ctx.strokeStyle = '#ffd700';
        } else {
            ctx.strokeStyle = '#555';
        }
        ctx.lineWidth = 2;
        roundRect(startX, itemY, itemWidth, itemHeight, 10);
        ctx.stroke();

        // Item name
        ctx.font = 'bold 22px Trebuchet MS, Century Gothic, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillStyle = item.owned ? '#53d769' : (isLocked ? '#666' : '#fff');
        ctx.fillText(item.name, startX + 15, itemY + 30);

        // Item description
        ctx.font = '16px Trebuchet MS, Century Gothic, sans-serif';
        ctx.fillStyle = isLocked ? '#666' : '#aaa';
        ctx.fillText(item.description, startX + 15, itemY + 55);

        // Price or status
        ctx.textAlign = 'right';
        if (item.owned) {
            ctx.font = 'bold 18px Trebuchet MS, Century Gothic, sans-serif';
            ctx.fillStyle = '#53d769';
            ctx.fillText('OWNED', startX + itemWidth - 15, itemY + 40);
        } else if (isLocked) {
            ctx.font = 'italic 16px Trebuchet MS, Century Gothic, sans-serif';
            ctx.fillStyle = '#666';
            ctx.fillText('🔒 LOCKED', startX + itemWidth - 15, itemY + 40);
        } else {
            ctx.font = 'bold 20px Trebuchet MS, Century Gothic, sans-serif';
            ctx.fillStyle = canAfford ? '#ffd700' : '#ff4444';
            ctx.fillText(`💰 ${item.cost}`, startX + itemWidth - 15, itemY + 40);

            if (canAfford) {
                // Buy button
                ctx.font = 'bold 14px Trebuchet MS, Century Gothic, sans-serif';
                ctx.fillStyle = '#ffd700';
                ctx.fillText('Click to buy', startX + itemWidth - 15, itemY + 65);
            }
        }
    });

    // Back button
    const backButtonX = canvas.width - 110;
    const backButtonY = canvas.height - 40;

    ctx.shadowColor = '#53d769';
    ctx.shadowBlur = 10;
    ctx.fillStyle = 'rgba(83, 215, 105, 0.3)';
    roundRect(backButtonX - 50, backButtonY - 25, 100, 50, 10);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.strokeStyle = '#53d769';
    ctx.lineWidth = 3;
    roundRect(backButtonX - 50, backButtonY - 25, 100, 50, 10);
    ctx.stroke();

    ctx.font = 'bold 20px Trebuchet MS, Century Gothic, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#53d769';
    ctx.fillText('BACK', backButtonX, backButtonY);
}

// Draw title screen
function drawTitleScreen() {
    // Background gradient - deeper colors
    const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    gradient.addColorStop(0, '#0d1117');
    gradient.addColorStop(0.5, '#1a1a2e');
    gradient.addColorStop(1, '#0f3460');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Decorative circles in background
    ctx.globalAlpha = 0.1;
    ctx.fillStyle = '#53d769';
    ctx.beginPath();
    ctx.arc(150, 150, 80, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#66b3ff';
    ctx.beginPath();
    ctx.arc(650, 450, 100, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Title with shadow
    ctx.shadowColor = '#53d769';
    ctx.shadowBlur = 20;
    ctx.fillStyle = '#eee';
    ctx.font = 'bold 90px Trebuchet MS, Century Gothic, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('OOGU BOOGU', canvas.width / 2, 180);
    ctx.shadowBlur = 0;

    // Subtitle with glow
    ctx.font = 'italic 38px Trebuchet MS, Century Gothic, sans-serif';
    ctx.fillStyle = '#53d769';
    ctx.fillText('Blob Warrior', canvas.width / 2, 230);

    // High Score and Coins display
    ctx.font = '22px Trebuchet MS, Century Gothic, sans-serif';
    ctx.fillStyle = '#ffd700';
    ctx.fillText(`High Score: ${game.highScore}`, canvas.width / 2, 270);
    ctx.fillText(`💰 Coins: ${game.coins}`, canvas.width / 2, 300);

    // Decorative line
    ctx.strokeStyle = '#53d769';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(canvas.width / 2 - 150, 250);
    ctx.lineTo(canvas.width / 2 + 150, 250);
    ctx.stroke();

    // Play button - rounded
    const playButtonX = canvas.width / 2;
    const playButtonY = 350;

    // Button glow
    ctx.shadowColor = '#53d769';
    ctx.shadowBlur = 15;
    ctx.fillStyle = 'rgba(83, 215, 105, 0.3)';
    roundRect(playButtonX - 120, playButtonY - 35, 240, 70, 20);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.strokeStyle = '#53d769';
    ctx.lineWidth = 4;
    roundRect(playButtonX - 120, playButtonY - 35, 240, 70, 20);
    ctx.stroke();

    // Centered text
    ctx.font = 'bold 50px Trebuchet MS, Century Gothic, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#53d769';
    ctx.fillText('PLAY', playButtonX, playButtonY);

    // Wardrobe button - rounded (left side)
    const buttonWidth = 180;
    const buttonHeight = 60;
    const buttonY = 470;
    const buttonSpacing = 30;
    const wardrobeButtonX = canvas.width / 2 - buttonWidth / 2 - buttonSpacing / 2;

    ctx.shadowColor = '#66b3ff';
    ctx.shadowBlur = 15;
    ctx.fillStyle = 'rgba(102, 179, 255, 0.3)';
    roundRect(wardrobeButtonX - buttonWidth / 2, buttonY - buttonHeight / 2, buttonWidth, buttonHeight, 15);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.strokeStyle = '#66b3ff';
    ctx.lineWidth = 3;
    roundRect(wardrobeButtonX - buttonWidth / 2, buttonY - buttonHeight / 2, buttonWidth, buttonHeight, 15);
    ctx.stroke();

    ctx.font = 'bold 28px Trebuchet MS, Century Gothic, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#66b3ff';
    ctx.fillText('WARDROBE', wardrobeButtonX, buttonY);

    // Shop button - rounded (right side)
    const shopButtonX = canvas.width / 2 + buttonWidth / 2 + buttonSpacing / 2;

    ctx.shadowColor = '#ffd700';
    ctx.shadowBlur = 15;
    ctx.fillStyle = 'rgba(255, 215, 0, 0.2)';
    roundRect(shopButtonX - buttonWidth / 2, buttonY - buttonHeight / 2, buttonWidth, buttonHeight, 15);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.strokeStyle = '#ffd700';
    ctx.lineWidth = 3;
    roundRect(shopButtonX - buttonWidth / 2, buttonY - buttonHeight / 2, buttonWidth, buttonHeight, 15);
    ctx.stroke();

    ctx.font = 'bold 28px Trebuchet MS, Century Gothic, sans-serif';
    ctx.fillStyle = '#ffd700';
    ctx.fillText('SHOP', shopButtonX, buttonY);

    // Footer tagline
    ctx.font = 'italic 20px Trebuchet MS, Century Gothic, sans-serif';
    ctx.fillStyle = '#888';
    ctx.fillText('Master the sword, conquer the levels', canvas.width / 2, 560);
}

// Game loop
function gameLoop() {
    if (!game.running) return;

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (game.state === 'title') {
        // Title screen
        drawTitleScreen();
    } else if (game.state === 'wardrobe') {
        // Wardrobe screen
        drawWardrobe();
    } else if (game.state === 'shop') {
        // Shop screen
        drawShop();
    } else if (game.state === 'playing') {
        // Update
        updatePlayer();
        updateEnemies();
        updateDashTrails();
        checkLevelComplete();

        // Draw
        drawPlatforms();
        drawObstacles();
        drawDashTrails();
        drawEnemies();
        drawPlayer();
        updateUI();
    } else if (game.state === 'paused') {
        // Draw game in background (frozen)
        drawPlatforms();
        drawObstacles();
        drawDashTrails();
        drawEnemies();
        drawPlayer();
        updateUI();

        // Draw pause menu on top
        drawPauseMenu();
    } else if (game.state === 'gameover') {
        // Draw game in background (frozen)
        drawPlatforms();
        drawObstacles();
        drawDashTrails();
        drawEnemies();
        drawPlayer();

        // Draw game over screen on top
        drawGameOver();
    }

    requestAnimationFrame(gameLoop);
}

// Start game
gameLoop();
