# Shortcuts for the 42eel-moun token. Everything runs on Solana devnet.
#
#   make create        create the token (once) and verify it
#   make verify        check every security promise on-chain
#   make new-address   generate a new recipient wallet
#   make send          send AMOUNT tokens to the recipient (or TO=<address>)
#   make balance       show the owner's and the recipient's balances
#   make demo          new-address + send + balance
#   make test          run the tests (needs `solana-test-validator --reset`)

CODE_DIR      := code
# keys/ is ignored by git, so the recipient keypair is never committed.
RECIPIENT_KEY := keys/recipient.json
AMOUNT        ?= 42
# Recipient address: the generated wallet, unless TO=<address> is given.
TO            ?= $(shell solana-keygen pubkey $(RECIPIENT_KEY) 2>/dev/null)

.PHONY: help install create verify new-address send balance demo test

help:
	@sed -n '3,9p' Makefile | sed 's/^# //'

# Install dependencies only when they are missing.
$(CODE_DIR)/node_modules:
	cd $(CODE_DIR) && npm install

install: $(CODE_DIR)/node_modules

# Stops with an error if deployment/deployed.json already exists.
create: install
	cd $(CODE_DIR) && npm run -s create-token
	@$(MAKE) --no-print-directory verify

# Exits with an error if any check prints FAIL.
verify: install
	cd $(CODE_DIR) && npm run -s verify

# Refuses to overwrite an existing recipient keypair.
new-address:
	@mkdir -p $(dir $(RECIPIENT_KEY))
	@solana-keygen new --no-bip39-passphrase --silent -o $(RECIPIENT_KEY)
	@echo "New address: $$(solana-keygen pubkey $(RECIPIENT_KEY))"

send: install
	@test -n "$(TO)" || { echo "No recipient: run 'make new-address' or pass TO=<address>"; exit 1; }
	cd $(CODE_DIR) && npm run -s transfer -- $(TO) $(AMOUNT)

balance: install
	@cd $(CODE_DIR) && npm run -s balance
	@test -z "$(TO)" || (cd $(CODE_DIR) && npm run -s balance -- $(TO))

demo:
	@$(MAKE) --no-print-directory new-address
	@$(MAKE) --no-print-directory send balance

test: install
	cd $(CODE_DIR) && npm test
