NPM ?= npm

.DEFAULT_GOAL := help

.PHONY: help install dev build preview typecheck quality complexity test e2e e2e-ui e2e-install clean

help:
	@echo OrgEdit - available make targets
	@echo   make install          Install dependencies
	@echo   make dev              Start the development server
	@echo   make build            Type-check and build for production
	@echo   make preview          Preview the production build
	@echo   make typecheck        Run TypeScript type checking
	@echo   make quality          Type-check and enforce the complexity budget
	@echo   make complexity       Report top functions by cognitive complexity
	@echo   make test             Run parser regression cases
	@echo   make e2e              Run Playwright end-to-end tests
	@echo   make e2e-ui           Run Playwright in UI mode
	@echo   make e2e-install      Install Chromium for Playwright
	@echo   make clean            Remove build and test artifacts

install:
	$(NPM) install

dev:
	$(NPM) run dev

build:
	$(NPM) run build

preview:
	$(NPM) run preview

typecheck:
	$(NPM) run typecheck

quality:
	$(NPM) run quality

complexity:
	$(NPM) run complexity

test:
	$(NPM) run test

e2e:
	$(NPM) run test:e2e

e2e-ui:
	$(NPM) run test:e2e:ui

e2e-install:
	$(NPM) run test:e2e:install

clean:
	node -e "const fs=require('fs');['dist','test-results','playwright-report','.tmp-parser-cases.cjs'].forEach((p)=>fs.rmSync(p,{recursive:true,force:true}))"
