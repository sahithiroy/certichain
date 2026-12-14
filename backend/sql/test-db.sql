-- Runs once when the MySQL container is first created: a separate database for automated tests.
CREATE DATABASE IF NOT EXISTS certichain_test;
GRANT ALL PRIVILEGES ON certichain_test.* TO 'certichain'@'%';
