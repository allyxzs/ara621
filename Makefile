.PHONY: build test demo grafico serve assets check clean

build:
	./bin/ara621 --version

test:
	node --test tests/*.test.ts

demo:
	./bin/ara621 demo

grafico:
	./bin/ara621 grafico > assets/grafico.svg

serve:
	./bin/ara621 serve

assets:
	python3 tools/make_assets.py

check: test
	./bin/ara621 grafico > /tmp/ara621-grafico-check.svg
	diff assets/grafico.svg /tmp/ara621-grafico-check.svg
	./bin/ara621 demo > /dev/null

clean:
	rm -rf node_modules dist
