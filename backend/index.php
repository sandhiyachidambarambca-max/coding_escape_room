<?php

declare(strict_types=1);

require_once __DIR__ . '/helpers/response.php';
require_once __DIR__ . '/helpers/SchemaMigrator.php';
require_once __DIR__ . '/config/database.php';
require_once __DIR__ . '/controllers/DashboardController.php';
require_once __DIR__ . '/controllers/InternController.php';
require_once __DIR__ . '/controllers/RoomController.php';
require_once __DIR__ . '/controllers/AttemptController.php';
require_once __DIR__ . '/controllers/ClassController.php';
require_once __DIR__ . '/controllers/LevelPackController.php';
require_once __DIR__ . '/controllers/RewardController.php';

sendCorsHeaders();

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$method = $_SERVER['REQUEST_METHOD'];

// Support both pretty URLs (/api/interns, /interns) and ?route=/interns
$route = $_GET['route'] ?? parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?? '/';
$route = '/' . trim((string) $route, '/');

// Strip optional base prefix when hosted in XAMPP subfolder e.g. /student-crm/backend/api/...
$route = preg_replace('#^.*/api#', '', $route);
if ($route === '' || $route === false) {
    $route = '/';
}
$route = '/' . trim($route, '/');

try {
    if ($method === 'GET' && ($route === '/' || $route === '/health')) {
        $dbConnected = false;
        $dbError = null;
        try {
            $pdo = Database::getConnection();
            $pdo->query('SELECT 1');
            SchemaMigrator::ensure($pdo);
            $dbConnected = true;
        } catch (Throwable $e) {
            $dbError = $e->getMessage();
        }
        jsonResponse([
            'ok' => true,
            'service' => 'Internship Management CRM - Coding Escape Room API',
            'db_connected' => $dbConnected,
            'db_error' => $dbError,
        ]);
    }

    if ($method === 'POST' && $route === '/setup') {
        Database::bootstrapFromSql();
        jsonResponse(['ok' => true, 'message' => 'MySQL database internship_crm initialized and seeded.']);
    }

    $pdo = Database::getConnection();
    SchemaMigrator::ensure($pdo);

    // Dashboard
    if ($method === 'GET' && $route === '/dashboard') {
        DashboardController::summary($pdo);
    }

    // Interns
    if ($method === 'GET' && $route === '/interns') {
        InternController::index($pdo);
    }
    if ($method === 'POST' && $route === '/interns') {
        InternController::store($pdo);
    }
    if (preg_match('#^/interns/(\d+)/request-domain$#', $route, $m) && $method === 'POST') {
        InternController::requestDomain($pdo, (int) $m[1]);
    }
    if (preg_match('#^/interns/(\d+)/approve-domain$#', $route, $m) && $method === 'POST') {
        InternController::approveDomain($pdo, (int) $m[1]);
    }
    if (preg_match('#^/interns/(\d+)$#', $route, $m)) {
        $internId = (int) $m[1];
        if ($method === 'PUT' || $method === 'PATCH') {
            InternController::update($pdo, $internId);
        }
        if ($method === 'DELETE') {
            InternController::destroy($pdo, $internId);
        }
    }

    // Escape Rooms
    if ($method === 'GET' && $route === '/rooms') {
        RoomController::index($pdo);
    }
    if ($method === 'POST' && $route === '/rooms') {
        RoomController::store($pdo);
    }
    if (preg_match('#^/rooms/(\d+)$#', $route, $m) && $method === 'GET') {
        RoomController::show($pdo, (int) $m[1]);
    }
    if (preg_match('#^/rooms/(\d+)/toggle$#', $route, $m) && ($method === 'PATCH' || $method === 'POST')) {
        RoomController::toggle($pdo, (int) $m[1]);
    }

    // Attempts & Live Escape Room Play
    if ($method === 'GET' && $route === '/attempts') {
        AttemptController::index($pdo);
    }
    if ($method === 'POST' && $route === '/attempts/start') {
        AttemptController::start($pdo);
    }
    if (preg_match('#^/attempts/(\d+)$#', $route, $m)) {
        $attemptId = (int) $m[1];
        if ($method === 'GET') {
            AttemptController::playState($pdo, $attemptId);
        }
        if ($method === 'PATCH' || $method === 'PUT') {
            AttemptController::update($pdo, $attemptId);
        }
    }
    if (preg_match('#^/attempts/(\d+)/submit$#', $route, $m) && $method === 'POST') {
        AttemptController::submitStage($pdo, (int) $m[1]);
    }
    if (preg_match('#^/attempts/(\d+)/hint$#', $route, $m) && $method === 'POST') {
        AttemptController::useHint($pdo, (int) $m[1]);
    }

    // Admin Master 100-Level Packs ("What students will play")
    if ($method === 'GET' && $route === '/level-packs') {
        LevelPackController::index($pdo);
    }
    if ($method === 'POST' && $route === '/level-packs') {
        LevelPackController::store($pdo);
    }
    if (preg_match('#^/level-packs/(\d+)$#', $route, $m)) {
        $packId = (int) $m[1];
        if ($method === 'GET') {
            LevelPackController::show($pdo, $packId);
        }
        if ($method === 'DELETE') {
            LevelPackController::destroy($pdo, $packId);
        }
    }
    if (preg_match('#^/level-packs/(\d+)/levels/(\d+)$#', $route, $m)) {
        $packId = (int) $m[1];
        $lvlNum = (int) $m[2];
        if ($method === 'PUT' || $method === 'PATCH' || $method === 'POST') {
            LevelPackController::upsertLevel($pdo, $packId, $lvlNum);
        }
        if ($method === 'DELETE') {
            LevelPackController::destroyLevel($pdo, $packId, $lvlNum);
        }
    }

    // Admin Classes & 100-Level Curriculum
    if ($method === 'GET' && $route === '/classes') {
        ClassController::index($pdo);
    }
    if ($method === 'POST' && $route === '/classes') {
        ClassController::store($pdo);
    }
    if (preg_match('#^/classes/(\d+)$#', $route, $m)) {
        $classId = (int) $m[1];
        if ($method === 'GET') {
            ClassController::show($pdo, $classId);
        }
        if ($method === 'DELETE') {
            ClassController::destroy($pdo, $classId);
        }
    }
    if (preg_match('#^/classes/(\d+)/toggle$#', $route, $m) && ($method === 'PATCH' || $method === 'POST')) {
        ClassController::toggle($pdo, (int) $m[1]);
    }
    if (preg_match('#^/classes/(\d+)/assign-pack$#', $route, $m) && $method === 'POST') {
        ClassController::assignPack($pdo, (int) $m[1]);
    }
    if (preg_match('#^/classes/(\d+)/levels/(\d+)$#', $route, $m) && ($method === 'PUT' || $method === 'PATCH')) {
        ClassController::updateLevel($pdo, (int) $m[1], (int) $m[2]);
    }
    if (preg_match('#^/classes/(\d+)/enroll$#', $route, $m) && $method === 'POST') {
        ClassController::enroll($pdo, (int) $m[1]);
    }
    if (preg_match('#^/classes/(\d+)/assign-task$#', $route, $m) && $method === 'POST') {
        ClassController::assignClassTask($pdo, (int) $m[1]);
    }

    // Student 100-Level Progression
    if ($method === 'GET' && $route === '/enrollments') {
        ClassController::listEnrollments($pdo);
    }
    if (preg_match('#^/enrollments/(\d+)$#', $route, $m) && $method === 'GET') {
        ClassController::enrollmentDetail($pdo, (int) $m[1]);
    }
    if (preg_match('#^/enrollments/(\d+)/assign-level$#', $route, $m) && $method === 'POST') {
        ClassController::assignLevel($pdo, (int) $m[1]);
    }
    if (preg_match('#^/enrollments/(\d+)/complete-level$#', $route, $m) && $method === 'POST') {
        ClassController::completeLevel($pdo, (int) $m[1]);
    }
    if (preg_match('#^/enrollments/(\d+)/reset$#', $route, $m) && $method === 'POST') {
        ClassController::resetEnrollment($pdo, (int) $m[1]);
    }
    if (preg_match('#^/enrollments/(\d+)/claim-bonus$#', $route, $m) && $method === 'POST') {
        RewardController::claimBonus($pdo, (int) $m[1]);
    }

    // Company Rewards & Catalog (XP, Badges, Trophies, Certificates)
    if ($method === 'GET' && $route === '/rewards') {
        RewardController::index($pdo);
    }
    if (preg_match('#^/rewards/(\d+)$#', $route, $m) && ($method === 'PATCH' || $method === 'PUT')) {
        RewardController::update($pdo, (int) $m[1]);
    }
    if ($method === 'POST' && $route === '/reward-catalog') {
        RewardController::storeCatalogItem($pdo);
    }
    if (preg_match('#^/reward-catalog/(\d+)$#', $route, $m)) {
        $catId = (int) $m[1];
        if ($method === 'PUT' || $method === 'PATCH') {
            RewardController::updateCatalogItem($pdo, $catId);
        }
        if ($method === 'DELETE') {
            RewardController::destroyCatalogItem($pdo, $catId);
        }
    }

    jsonError("Endpoint not found: {$method} {$route}", 404);
} catch (PDOException $e) {
    jsonError('Database error: ' . $e->getMessage(), 500);
} catch (Throwable $e) {
    jsonError('Server error: ' . $e->getMessage(), 500);
}
