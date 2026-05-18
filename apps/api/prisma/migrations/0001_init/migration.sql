-- CreateEnum
CREATE TYPE "severity_level" AS ENUM ('critical', 'high', 'medium', 'low', 'info');
CREATE TYPE "data_source_status" AS ENUM ('online', 'degraded', 'offline', 'unknown');
CREATE TYPE "alert_category" AS ENUM ('weather', 'traffic', 'transport', 'urban', 'environment', 'system');
CREATE TYPE "alert_type" AS ENUM ('weather-event', 'air-quality', 'traffic-congestion', 'traffic-accident', 'transport-delay', 'power-outage', 'flood-risk', 'system');
CREATE TYPE "traffic_level" AS ENUM ('free', 'slow', 'heavy', 'blocked');
CREATE TYPE "transport_status" AS ENUM ('normal', 'delayed', 'suspended', 'modified');
CREATE TYPE "user_role" AS ENUM ('admin', 'analyst', 'viewer');
CREATE TYPE "insight_type" AS ENUM ('correlation', 'anomaly', 'trend', 'prediction', 'comparison', 'ranking');

-- CreateExtension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- CreateTable: users
CREATE TABLE "users" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "role" "user_role" NOT NULL DEFAULT 'viewer',
    "avatar_url" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "last_login_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateTable: refresh_tokens
CREATE TABLE "refresh_tokens" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "user_id" UUID NOT NULL,
    "token_hash" TEXT NOT NULL,
    "expires_at" TIMESTAMPTZ NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    "revoked_at" TIMESTAMPTZ,
    CONSTRAINT "refresh_tokens_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "refresh_tokens_user_id_idx" ON "refresh_tokens"("user_id");
CREATE INDEX "refresh_tokens_token_hash_idx" ON "refresh_tokens"("token_hash");

-- CreateTable: data_sources
CREATE TABLE "data_sources" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "short_name" TEXT NOT NULL,
    "category" "alert_category" NOT NULL,
    "api_endpoint" TEXT NOT NULL,
    "docs_url" TEXT,
    "icon" TEXT,
    "cache_ttl_sec" INTEGER NOT NULL DEFAULT 900,
    "status" "data_source_status" NOT NULL DEFAULT 'unknown',
    "latency_ms" INTEGER,
    "last_success_at" TIMESTAMPTZ,
    "last_error_at" TIMESTAMPTZ,
    "last_error" TEXT,
    "rate_limit_hour" INTEGER,
    "rate_remaining" INTEGER,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT "data_sources_pkey" PRIMARY KEY ("id")
);

-- CreateTable: weather_snapshots
CREATE TABLE "weather_snapshots" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "source_id" TEXT NOT NULL,
    "lat" DECIMAL(8,6) NOT NULL,
    "lng" DECIMAL(9,6) NOT NULL,
    "city" TEXT NOT NULL,
    "state_code" CHAR(2) NOT NULL,
    "temperature" DECIMAL(5,2),
    "feels_like" DECIMAL(5,2),
    "humidity" INTEGER,
    "wind_speed" DECIMAL(6,2),
    "wind_direction" INTEGER,
    "precipitation" DECIMAL(6,2),
    "weather_code" INTEGER,
    "uv_index" INTEGER,
    "pressure" DECIMAL(7,2),
    "visibility" DECIMAL(6,2),
    "cloud_cover" INTEGER,
    "raw_payload" JSONB,
    "collected_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT "weather_snapshots_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "weather_snapshots_city_collected_at_idx" ON "weather_snapshots"("city", "collected_at" DESC);

-- CreateTable: air_quality_readings
CREATE TABLE "air_quality_readings" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "source_id" TEXT NOT NULL,
    "station_name" TEXT NOT NULL,
    "lat" DECIMAL(8,6) NOT NULL,
    "lng" DECIMAL(9,6) NOT NULL,
    "city" TEXT NOT NULL,
    "aqi" INTEGER NOT NULL,
    "category" TEXT NOT NULL,
    "pm25" DECIMAL(7,3),
    "pm10" DECIMAL(7,3),
    "o3" DECIMAL(7,3),
    "no2" DECIMAL(7,3),
    "so2" DECIMAL(7,3),
    "co" DECIMAL(7,3),
    "raw_payload" JSONB,
    "collected_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT "air_quality_readings_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "air_quality_readings_station_time_idx" ON "air_quality_readings"("station_name", "collected_at" DESC);

-- CreateTable: traffic_incidents
CREATE TABLE "traffic_incidents" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "external_id" TEXT,
    "source_id" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "severity" "severity_level" NOT NULL,
    "lat" DECIMAL(8,6),
    "lng" DECIMAL(9,6),
    "city" TEXT,
    "affected_roads" TEXT[],
    "delay_minutes" INTEGER,
    "length_km" DECIMAL(6,2),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "started_at" TIMESTAMPTZ NOT NULL,
    "estimated_end_at" TIMESTAMPTZ,
    "resolved_at" TIMESTAMPTZ,
    "raw_payload" JSONB,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT "traffic_incidents_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "traffic_incidents_external_id_key" ON "traffic_incidents"("external_id");
CREATE INDEX "traffic_incidents_active_idx" ON "traffic_incidents"("is_active", "started_at" DESC);

-- CreateTable: transport_lines
CREATE TABLE "transport_lines" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" TEXT NOT NULL DEFAULT 'bus',
    "origin" TEXT,
    "destination" TEXT,
    "color" TEXT,
    "status" "transport_status" NOT NULL DEFAULT 'normal',
    "avg_delay_min" INTEGER NOT NULL DEFAULT 0,
    "source_id" TEXT,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT "transport_lines_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "transport_lines_code_type_key" ON "transport_lines"("code", "type");

-- CreateTable: alerts
CREATE TABLE "alerts" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "external_id" TEXT,
    "type" "alert_type" NOT NULL,
    "category" "alert_category" NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "severity" "severity_level" NOT NULL,
    "lat" DECIMAL(8,6),
    "lng" DECIMAL(9,6),
    "city" TEXT,
    "affected_area" TEXT,
    "source_id" TEXT,
    "source_name" TEXT NOT NULL,
    "source_url" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "started_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    "estimated_end_at" TIMESTAMPTZ,
    "ended_at" TIMESTAMPTZ,
    "metadata" JSONB,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT "alerts_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "alerts_active_idx" ON "alerts"("is_active", "started_at" DESC);
CREATE INDEX "alerts_category_idx" ON "alerts"("category", "is_active");
CREATE INDEX "alerts_severity_idx" ON "alerts"("severity", "is_active");

-- CreateTable: insights
CREATE TABLE "insights" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "type" "insight_type" NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "severity" "severity_level" NOT NULL,
    "confidence" DECIMAL(4,3) NOT NULL,
    "related_entities" TEXT[],
    "metadata" JSONB,
    "generated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    "expires_at" TIMESTAMPTZ,
    CONSTRAINT "insights_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "insights_generated_at_idx" ON "insights"("generated_at" DESC);

-- CreateTable: audit_log
CREATE TABLE "audit_log" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "user_id" UUID,
    "action" TEXT NOT NULL,
    "entity" TEXT NOT NULL,
    "entity_id" TEXT,
    "ip_address" INET,
    "user_agent" TEXT,
    "payload" JSONB,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT "audit_log_pkey" PRIMARY KEY ("id")
);

-- AddForeignKeys
ALTER TABLE "refresh_tokens" ADD CONSTRAINT "refresh_tokens_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "weather_snapshots" ADD CONSTRAINT "weather_snapshots_source_id_fkey"
    FOREIGN KEY ("source_id") REFERENCES "data_sources"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "air_quality_readings" ADD CONSTRAINT "air_quality_readings_source_id_fkey"
    FOREIGN KEY ("source_id") REFERENCES "data_sources"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "traffic_incidents" ADD CONSTRAINT "traffic_incidents_source_id_fkey"
    FOREIGN KEY ("source_id") REFERENCES "data_sources"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "transport_lines" ADD CONSTRAINT "transport_lines_source_id_fkey"
    FOREIGN KEY ("source_id") REFERENCES "data_sources"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "alerts" ADD CONSTRAINT "alerts_source_id_fkey"
    FOREIGN KEY ("source_id") REFERENCES "data_sources"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "audit_log" ADD CONSTRAINT "audit_log_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Auto-updated_at trigger (reuse function from init.sql if already exists)
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$ BEGIN NEW.updated_at = NOW(); RETURN NEW; END; $$ LANGUAGE plpgsql;

CREATE TRIGGER trg_users_updated_at BEFORE UPDATE ON "users"
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_traffic_updated_at BEFORE UPDATE ON "traffic_incidents"
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_alerts_updated_at BEFORE UPDATE ON "alerts"
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_data_sources_updated_at BEFORE UPDATE ON "data_sources"
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
