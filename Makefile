.PHONY: help build up down logs restart clean test

help: ## Show this help message
	@echo 'Usage: make [target]'
	@echo ''
	@echo 'Available targets:'
	@awk 'BEGIN {FS = ":.*?## "} /^[a-zA-Z_-]+:.*?## / {printf "  %-15s %s\n", $$1, $$2}' $(MAKEFILE_LIST)

build: ## Build Docker images
	docker-compose build

up: ## Start services
	docker-compose up -d
	@echo ''
	@echo '✅ Services started!'
	@echo '📚 Swagger: http://localhost:8080/api/docs'
	@echo '📊 Stats: http://localhost:8080/stats'
	@echo ''

down: ## Stop services
	docker-compose down

logs: ## Show logs
	docker-compose logs -f

logs-proxy: ## Show proxy logs only
	docker-compose logs -f proxy

logs-redis: ## Show redis logs only
	docker-compose logs -f redis

restart: ## Restart services
	docker-compose restart

restart-proxy: ## Restart proxy only
	docker-compose restart proxy

clean: ## Stop and remove everything
	docker-compose down -v --remove-orphans
	docker system prune -f

ps: ## Show running containers
	docker-compose ps

exec-proxy: ## Execute shell in proxy container
	docker-compose exec proxy sh

exec-redis: ## Execute redis-cli
	docker-compose exec redis redis-cli

test: ## Test the proxy
	@echo 'Testing proxy...'
	curl -s http://localhost:8080/sites/MLA | head -5
	@echo ''
	@echo 'Testing stats...'
	curl -s http://localhost:8080/stats | head -10

stats: ## Show current stats
	@curl -s http://localhost:8080/stats | jq '.'
