.PHONY: help clean install test mfe-shared-build mfe-shared-dev mfe-shell-build mfe-shell-test mfe-shell-dev mfe-shell-docker mfe-shell-docker-run mfe1-dev mfe1-docker mfe1-docker-run

BASE_DIR := $(dir $(abspath $(lastword $(MAKEFILE_LIST))))

mfe-shell_PORT ?= 4200
mfe1_PORT ?= 3000

mfe-shell_DOCKER_BUILD_OPTS := --secret id=NODE_AUTH_TOKEN,env=NODE_AUTH_TOKEN
mfe1_DOCKER_BUILD_OPTS := --secret id=NODE_AUTH_TOKEN,env=NODE_AUTH_TOKEN

help:
	@echo "Available targets:"
	@echo "  install              Install npm dependencies in mfe-shell-container and mfe1-container"
	@echo "  test                 Build @polecatworks/mfe-shared and run Vitest unit tests"
	@echo "  mfe-shared-build     Build @polecatworks/mfe-shared"
	@echo "  mfe-shared-dev       Build and npm-link @polecatworks/mfe-shared locally"
	@echo "  mfe-shell-build      Build @polecatworks/mfe-shared and mfe-shell-container"
	@echo "  mfe-shell-test       Run mfe-shell-container & mfe-shared Vitest suite"
	@echo "  mfe-shell-dev        Start mfe-shell-container dev server on port $(mfe-shell_PORT)"
	@echo "  mfe-shell-docker     Build mfe-shell-container Docker image"
	@echo "  mfe-shell-docker-run Run mfe-shell-container Docker image on port $(mfe-shell_PORT)"
	@echo "  mfe1-dev             Start mfe1-container dev server on port $(mfe1_PORT)"
	@echo "  mfe1-docker          Build mfe1-container Docker image"
	@echo "  mfe1-docker-run      Run mfe1-container Docker image on port $(mfe1_PORT)"
	@echo "  clean                Remove node_modules and dist directories"

clean:
	rm -rf mfe-shell-container/node_modules
	rm -rf mfe-shell-container/dist
	rm -rf mfe1-container/node_modules
	rm -rf mfe1-container/dist

install:
	cd mfe-shell-container && npm install
	cd mfe1-container && npm install

mfe-shell-container/node_modules/.bin/ng:
	@echo "Installing node modules in mfe-shell-container"
	cd $(BASE_DIR)/mfe-shell-container && npm install

mfe-shared-build: mfe-shell-container/node_modules/.bin/ng
	cd mfe-shell-container && npm run mfe-shared

mfe-shared-dev: mfe-shared-build
	@echo "Linking @polecatworks/mfe-shared for local development"
	cd mfe-shell-container/dist/mfe-shared && npm link

mfe-shell-build: mfe-shell-container/node_modules/.bin/ng
	cd mfe-shell-container && npm run build

mfe-shell-test: mfe-shared-build
	cd mfe-shell-container && npx vitest run

test: mfe-shell-test

mfe-shell-dev: mfe-shell-container/node_modules/.bin/ng
	cd mfe-shell-container && npx ng serve --port $(mfe-shell_PORT)

mfe-shell-docker:
	cd mfe-shell-container && docker build ${mfe-shell_DOCKER_BUILD_OPTS} -t mfe-shell-container .

mfe-shell-docker-run: mfe-shell-docker
	docker run -it --rm -p $(mfe-shell_PORT):8080 mfe-shell-container

mfe1-container/node_modules/.bin/ng: mfe1-container/package.json
	@echo "Installing node modules in mfe1-container"
	cd $(BASE_DIR)/mfe1-container && npm install

mfe1-dev: mfe1-container/node_modules/.bin/ng
	cd mfe1-container && npx ng serve --port $(mfe1_PORT)

mfe1-docker:
	cd mfe1-container && docker build ${mfe1_DOCKER_BUILD_OPTS} -t mfe1-container .

mfe1-docker-run: mfe1-docker
	docker run -it --rm -p $(mfe1_PORT):8080 mfe1-container
