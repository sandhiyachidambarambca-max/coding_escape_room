<?php

declare(strict_types=1);

require_once __DIR__ . '/../helpers/env.php';

class Database
{
    private static ?PDO $instance = null;
    private static bool $envLoaded = false;

    public static function getConfig(): array
    {
        if (!self::$envLoaded) {
            loadEnvFile(__DIR__ . '/../.env');
            loadEnvFile(__DIR__ . '/../../.env');
            self::$envLoaded = true;
        }

        return [
            'host' => getenv('DB_HOST') ?: '127.0.0.1',
            'port' => getenv('DB_PORT') ?: '3306',
            'name' => getenv('DB_NAME') ?: 'internship_crm',
            'user' => getenv('DB_USER') ?: 'root',
            'pass' => getenv('DB_PASS') !== false ? getenv('DB_PASS') : '',
        ];
    }

    public static function getConnection(): PDO
    {
        if (self::$instance !== null) {
            return self::$instance;
        }

        $cfg = self::getConfig();
        $dsn = sprintf(
            'mysql:host=%s;port=%s;dbname=%s;charset=utf8mb4',
            $cfg['host'],
            $cfg['port'],
            $cfg['name']
        );

        $options = [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ];

        self::$instance = new PDO($dsn, $cfg['user'], $cfg['pass'], $options);
        return self::$instance;
    }

    public static function bootstrapFromSql(): void
    {
        $cfg = self::getConfig();
        $dsn = sprintf('mysql:host=%s;port=%s;charset=utf8mb4', $cfg['host'], $cfg['port']);
        $pdo = new PDO($dsn, $cfg['user'], $cfg['pass'], [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_EMULATE_PREPARES => true,
        ]);

        $sqlPath = __DIR__ . '/../sql/schema.sql';
        if (!file_exists($sqlPath)) {
            throw new RuntimeException('schema.sql not found.');
        }

        $sql = file_get_contents($sqlPath);
        if ($sql === false) {
            throw new RuntimeException('Unable to read schema.sql.');
        }

        $pdo->exec($sql);
        self::$instance = null;

        require_once __DIR__ . '/../helpers/LevelGenerator.php';
        $db = self::getConnection();
        LevelGenerator::seedDefaultClassesIfEmpty($db);
    }
}
