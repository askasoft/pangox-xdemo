var main = {
	base: '',
	cookie: { expires: 180 },
	labels: {
		ja: {
			ok: 'はい',
			cancel: 'キャンセル',
			close: '閉じる'
		},
		zh: {
			ok: '确定',
			cancel: '取消',
			close: '关闭'
		},
		en : {
			ok: 'OK',
			cancel: 'Cancel',
			close: 'Close'
		}
	},

	meta_props: function() {
		var p = 'xdemo:', m = { lang: $('html').attr('lang') || 'en' };
		$('meta').each(function() {
			var $t = $(this), a = $t.attr('property');
			if (a && a.substring(0, p.length) == p) {
				m[a.substring(p.length)] = $t.attr('content');
			}
		});
		return m;
	},

	to_date: function(d) {
		return typeof(d) == 'string' ? new Date(d) : d;
	},
	format_date: function(d) {
		return d ? main.to_date(d).toLocaleDateString('sv-SE') : ''; // yyyy-MM-dd
	},
	format_hms: function(d) {
		return d ? main.to_date(d).toLocaleTimeString('sv-SE') : ''; // HH:mm:ss
	},
	format_time: function(d) {
		return d ? main.to_date(d).toLocaleString('sv-SE') : ''; // yyyy-MM-dd HH:mm:ss
	},
	comma: function(n) {
		return isNaN(n) ? n : parseInt(n).toLocaleString();
	},

	isURL: function(s) {
		return /^https?:\/\/[\w~!@#\$%&\*\(\)_\-\+=\[\]\|:;,\.\?\/']+$/i.test(s + '');
	},

	safe_parse_json: function(s, d) {
		try {
			return JSON.parse(s);
		} catch (e) {
			console.error(e);
			return d || s;
		}
	},

	// session storage
	ssload: function(k) {
		try {
			var s = sessionStorage[k];
			if (s) {
				return JSON.parse(s);
			}
		} catch (e) {
			console.error(e);
		}
		return {};
	},
	sssave: function(k, o) {
		try {
			sessionStorage[k] = JSON.stringify(o);
		} catch (e) {
			console.error(e);
		}
	},

	// local storage
	lsload: function(k) {
		try {
			var s = localStorage[k];
			if (s) {
				return JSON.parse(s);
			}
		} catch (e) {
			console.error(e);
		}
		return {};
	},
	lssave: function(k, o) {
		try {
			localStorage[k] = JSON.stringify(o);
		} catch (e) {
			console.error(e);
		}
	},

	// replace location search
	location_replace_search: function(vs) {
		var p = $.extend({}, vs);

		delete p.o; // order
		delete p.p; // page
		delete p.l; // limit

		var q = $.param(p, true);
		history.replaceState(null, null, location.href.split('?')[0] + (q ? '?' + q : ''));
	},

	// load mask
	loadmask: function() {
		$('body').loadmask();
	},
	unloadmask: function() {
		$('body').unloadmask();
	},

	// ajax setup token header
	ajax_setup: function() {
		$.ajaxPrefilter(function(options, original, xhr) {
			xhr.setRequestHeader('X-CSRF-TOKEN', main.token);
		});
	},

	// ajaf error handler
	ajaf_error: function(data) {
		data = main.safe_parse_json(data);
		if (data && data.error) {
			$.toast({
				icon: 'error',
				text: data.error
			});
			return true;
		}
		return false;
	},

	// ajax error handler
	ajax_errmsg: function(xhr, status, err) {
		// https://developer.mozilla.org/en-US/docs/Web/API/XMLHttpRequest/readyState
		if (xhr.readyState != XMLHttpRequest.DONE) {
			return 'Failed to connect to the server.';
		}

		err = (xhr.status ? xhr.status + ' ' : '') + (err || status || 'error');
		if (xhr.responseJSON) {
			err = xhr.responseJSON.error || JSON.stringify(xhr.responseJSON, null, 2) || err;
		}
		return err;
	},
	ajax_error: function(xhr, status, err, $f) {
		var afterHidden;
		if (xhr.status == 401 || xhr.status == 403) { // unauthorized, forbidden
			afterHidden = function() {
				location.href = main.base + '/login/?origin=' + encodeURIComponent(location.pathname + location.search + location.hash);
			};
		}

		err = main.ajax_errmsg(xhr, status, err);
		if (!Array.isArray(err)) {
			err = [ err ];
		}

		var msgs = [];
		err.forEach(function(e) {
			if (e.param) {
				main.form_add_invalid($f, e);
			}
			msgs.push((e.label ? e.label + ': ' : '') + (e.message || e + ""));
		});

		if (msgs.length == 1) {
			msgs = msgs[0];
		}

		$.toast({
			icon: 'error',
			text: msgs,
			afterHidden: afterHidden
		});
	},
	ajax_success: function(data) {
		if (data.success) {
			$.toast({
				icon: 'success',
				text: data.success
			});
		}
		if (data.warning) {
			$.toast({
				icon: 'warning',
				text: data.warning
			});
		}
	},
	popup_ajax_fail: function() {
		return function(xhr, status, err) {
			err = main.ajax_errmsg(xhr, status, err);
			$(this).empty().append($('<div class="ui-popup-error text">').text(err));
		}
	},

	form_input_values: function($f) {
		var vs = $f.formValues();
		for (var k in vs) {
			if ($f.find('[name="'+ k +'"]').prop('type') == 'checkbox') {
				// do not delete empty check value
				continue;
			}

			if (!vs[k]) {
				delete vs[k];
			}
		}
		return vs;
	},
	form_has_inputs: function($f) {
		var f = function() {
			var $i = $(this);
			if ($i.hasClass('ignore') || $i.attr('type') == 'hidden') {
				return false;
			}
			if ($i.is(':checkbox')) {
				return $i.is(':checked');
			}
			var v = $i.val();
			return v && v.length > 0;
		};
		return $f.find('input, select').filter(f).length;
	},
	form_clear_invalid: function($f) {
		$f.find('.is-invalid').removeClass('is-invalid').end().find('.verr').remove();
	},
	form_add_invalid: function($f, err) {
		if ($f && $f.length) {
			var $i = $f.find('[name="' + err.param + '"]');
			$i.addClass('is-invalid');
			$i.eq(0).closest('div').append($('<div class="verr">').text(err.message));
		}
	},
	form_ajax_error: function($f) {
		return function(xhr, status, err) {
			main.ajax_error(xhr, status, err, $f);
		};
	},
	form_ajax_start: function($f) {
		return function() {
			main.form_clear_invalid($f);
			$f.loadmask();
		};
	},
	form_ajax_end: function($f) {
		return function() {
			$f.unloadmask();
		};
	},

	// show alert
	show_alert: function($c, type, msgs) {
		var icons = {
			'danger': 'fa-circle-exclamation',
			'warning': 'fa-triangle-exclamation',
			'success': 'fa-check',
			'primary': 'fa-circle-info'
		};

		var $a = $('<div class="alert alert-primary alert-dismissible"></div>').appendTo($c);
		$('<button type="button" class="btn-close" data-bs-dismiss="alert"></button>').appendTo($a);

		var $ul = $('<ul class="fa-ul"></ul>').appendTo($a);
		var add = function(msg) {
			var $li = $('<li><span class="fa-li"><i class="fas fa-fw ' + icons[type] + '"></i></span></li>');
			var $sp = $('<span></span>').text(msg);
			$li.append($sp).appendTo($ul);
		};

		if (Array.isArray(msgs)) {
			msgs.forEach(add);
		} else {
			add(msgs);
		}
	},

	// ui
	ui_init: function($d) {
		$d.find('.nav-tabs').each(function() { new bootstrap.Tab(this); });
		$d.find('[data-spy="fieldset"]').fieldset();
		$d.find('[data-spy="niceSelect"]').niceSelect();
		$d.find('[data-spy="uploader"]').uploader();
		$d.find('[textclear]').textclear();
		$d.find('[textstrip]').textstrip();
		$d.find('textarea[autosize]').autosize();
		$d.find('textarea[enterfire]').enterfire();
		$d.find('[linkify]').linkify();
		main.summernote($d.find('textarea[summernote]'));
	},

	// list
	list_init: function(name, sskey) {
		var $l = $('#' + name + '_list'), $f = $('#' + name + '_listform');

		if (!location.search) {
			$f.formValues(main.ssload(sskey), true);
		}
		if (main.form_has_inputs($f)) {
			$('#' + name + '_listfset').fieldset('expand', 'show');
		}

		$l.on('goto.pager', '.ui-pager', function(evt, pno) {
			$f.find('input[name="p"]').val(pno).end().submit();
		});
		$l.on('change', '.ui-pager select', function() {
			$f.find('input[name="l"]').val($(this).val()).end().submit();
		});
		$l.on('sort.sortable', '.s-table', function(evt, order) {
			$f.find('input[name="o"]').val(order);
			$f.submit();
		});
	},
	list_build: function($l, data) {
		$l.html(data);

		$l.find('[checkall]').checkall();
		$l.find('[enableby]').enableby();
		$l.find('[toggleby]').toggleby();
		$l.find('[data-spy="pager"]').pager();
		$l.find('[data-spy="sortable"]').sortable();
	},
	list_builder: function($l, callback) {
		return function(data) {
			main.list_build($l, data);
			if (callback) {
				setTimeout(callback, 100);
			}
		};
	},

	// popup info message box
	popup_info: function(s, el) {
		main.popup_message($.extend({ type: 'info', icon: 'fas fa-3x fa-circle-info' }, s), el);
	},

	// popup warn message box
	popup_warn: function(s, el) {
		main.popup_message($.extend({ type: 'warn', icon: 'fas fa-3x fa-triangle-exclamation' }, s), el);
	},

	// popup error message box
	popup_error: function(s, el) {
		main.popup_message($.extend({ type: 'error', icon: 'fas fa-3x fa-circle-exclamation' }, s), el);
	},

	// popup message box
	popup_message: function(s, el) {
		s = $.extend({ type: '', icon: '' }, s);

		var $p = $('#main_popup_message');
		if (!$p.length) {
			$p = $('<div id="main_popup_message">'
				+ '<h5 class="ui-popup-header"></h5>'
				+ '<div class="ui-popup-body">'
					+ '<div class="msg"></div>'
				+ '</div>'
			+ '</div>');
		}

		$p.attr('class', 'ui-popup s-popup-msgbox ' + s.type);

		var $ph = $p.find('.ui-popup-header');
		if (s.title) {
			$ph.text(s.title).show();
		} else {
			$ph.hide();
		}

		var $pm = $p.find('.msg');
		if (s.content) {
			$pm.html(s.content);
		} else {
			$pm.text(s.message);
		}

		$p.find('.icon').remove();
		if (s.icon) {
			$('<i>').addClass('icon ' + s.icon).insertBefore($pm);
		}

		$p.popup($.extend({ position: el ? 'auto' : 'center' }, s.popup)).popup('show', el);
	},

	// popup warn confirm message box
	popup_warn_confirm: function(s, el) {
		main.popup_confirm($.extend({
			type: 'warn',
			icon: 'fas fa-3x fa-triangle-exclamation',
			btns: { ok: { style: 'btn-warning' } },
		}, s), el);
	},

	// popup danger confirm message box
	popup_danger_confirm: function(s, el) {
		main.popup_confirm($.extend({
			type: 'danger',
			icon: 'fas fa-3x fa-triangle-exclamation',
			btns: { ok: { style: 'btn-danger' } },
		}, s), el);
	},

	// popup fatal confirm message box
	popup_fatal_confirm: function(s, el) {
		main.popup_confirm($.extend({
			type: 'fatal',
			icon: 'fas fa-3x fa-triangle-exclamation',
			btns: { ok: { style: 'btn-danger'} },
			confirm: {
				label: '続行するには「DELETE」と入力してください',
				input: 'DELETE'
			}
		}, s), el);
	},

	// popup confirm message box
	popup_confirm: function(s, el) {
		s = $.extend({
			type: '',
			icon: '',
			btns: {},
			focus: ''
		}, s);

		var $p = $('#main_popup_confirm');
		if (!$p.length) {
			$p = $('<form id="main_popup_confirm">'
				+ '<h5 class="ui-popup-header"></h5>'
				+ '<div class="ui-popup-body">'
					+ '<i class="icon"></i>'
					+ '<div class="msg"></div>'
				+ '</div>'
				+ '<div class="ui-popup-footer">'
					+ '<button class="ok" type="submit"><i></i> <span></span></button>\n'
					+ '<button class="cancel" popup-dismiss="true"><i></i> <span></span></button>'
				+ '</div>'
			+ '</form>');

			$p.on('submit', function() {
				$p.data('onok', true).popup('hide');
				return false;
			});
			$p.on('hidden.popup', function() {
				($p.data('popc')[$p.data('onok') ? 'onok' : 'oncancel'] || function() {})();
			});
			$p.on('input', 'input[name=confirm]', function() {
				$p.find('.ok').prop('disabled', $(this).val() !== $(this).attr('placeholder'));
			});
		}

		$p.attr('class', 'ui-popup s-popup-msgbox ' + s.type);

		$p.data({ 'popc': s, 'onok': false });
		
		var $ph = $p.find('.ui-popup-header');
		if (s.title) {
			$ph.text(s.title).show();
		} else {
			$ph.hide();
		}

		var $m = $p.find('.msg');
		if (s.content) {
			$m.html(s.content);
		} else {
			$m.text(s.message);
		}

		if (s.confirm) {
			$m.append($('<div class="confirm">').append(
				$('<label class="form-label small text-muted">').text(s.confirm.label || '続行するには「DELETE」と入力してください'),
				$('<input type="text" class="form-control" name="confirm" autocomplete="off">').attr('placeholder', s.confirm.input || 'DELETE')
			));
		}

		$p.find('.icon').attr('class', 'icon ' + (s.icon || 'far fa-3x fa-circle-question text-primary'));

		var ok = s.btns.ok || {};
		$p.find('.ok').attr('class', 'ok btn ' + (ok.style || 'btn-primary')).prop('disabled', !!s.confirm)
			.find('i').attr('class', ok.icon || 'fas fa-check').end()
			.find('span').text(ok.text || main.labels[main.lang].ok);

		var cancel = s.btns.cancel || {};
		$p.find('.cancel').attr('class', 'cancel btn ' + (cancel.style || 'btn-secondary'))
			.find('i').attr('class', cancel.icon || 'fas fa-xmark').end()
			.find('span').text(cancel.text || main.labels[main.lang].cancel);
	
		$p.popup($.extend({
			closer: false,
			mask: true,
			scroll: false,
			position: el ? 'auto' : 'center',
			focus: s.focus || (s.confirm ? '.confirm input' : '.ok')
		}, s.popup)).popup('show', el);
	},

	// detail popup
	detail_popup_shown: function($d) {
		$d.find('.ui-popup-body').prop('scrollTop', 0);
		main.ui_init($d);
		$(window).trigger('resize');
	},
	detail_popup_shown2: function($d) {
		$d.find('.ui-popup-body > *').prop('scrollTop', 0);
		main.detail_popup_shown($d);
	},
	detail_popup_prevnext: function($d, $l, idpx) {
		var $p = $d.find('.prev'), $n = $d.find('.next');

		var id = $d.find('input[name=id]').val(), $tr = $(idpx + id), $pg = $l.find('.ui-pager > .pagination');
		var prev = $tr.prev('tr').length || $pg.find('.page-item.prev.disabled').length == 0;
		var next = $tr.next('tr').length || $pg.find('.page-item.next.disabled').length == 0;

		$p.toggle(id != '0' && prev);
		$n.toggle(id != '0' && next);
	},
	detail_popup_keydown: function(evt) {
		if (evt.altKey) {
			switch (evt.key) {
			case 'ArrowLeft':
				evt.preventDefault();
				var $p = $(this).children('.prev');
				if (!$p.is(':hidden')) {
					$p.trigger('click');
				}
				break;
			case 'ArrowRight':
				evt.preventDefault();
				var $n = $(this).children('.next');
				if (!$n.is(':hidden')) {
					$n.trigger('click');
				}
				break;
			}
		}
	},

	// bulk edit
	bulkedit_editsel_popup: function(name) {
		var ids = main.get_table_checked_ids($('#' + name + '_table'));
		$('#' + name + '_bulkedit_popup')
			.find('.editsel').show().end()
			.find('.editall').hide().end()
			.find('input[name=id]').val(ids.join(',')).end()
			.popup('show');
		return false;
	},
	bulkedit_editall_popup: function(name) {
		$('#' + name + '_bulkedit_popup')
			.find('.editsel').hide().end()
			.find('.editall').show().end()
			.find('input[name=id]').val('*').end()
			.popup('show');
		return false;
	},
	bulkedit_label_click: function() {
		var $t = $(this), $i = $t.parent().next().find(':input');
		$i.prop('disabled', !$t.prop('checked'));
		if ($i.data('spy') == 'niceSelect') {
			$i.niceSelect('update');
		}
		// NOTE: do not 'return false', otherwise 'update' button can not be enabled.
	},

	// table
	get_table_trs: function(px, ids) {
		var trs = [];
		ids.forEach(function(v) {
			trs.push(px + v);
		});
		return $(trs.join(','));
	},
	get_table_checked_ids: function($tb) {
		var ids = [];
		$tb.find('td.check > input:checked').each(function() {
			ids.push($(this).val());
		});
		return ids;
	},
	set_table_tr_values: function($tr, vs, labels, prefix) {
		labels ||= {};
		prefix ||= '';
		for (var k in vs) {
			var v = vs[k];
			if (v === null) {
				v = '';
			}
			if (typeof(v) == 'object') {
				continue;
			}

			var name = prefix + k, $td = $tr.find('td.' + name);
			if ($td.length == 0 || $td.hasClass('ro')) {
				continue;
			}

			var $c = $td.children('a, s, p, pre, button');
			if (typeof(v) == 'undefined') {
				v = '';
			}

			var lbls = labels[name];
			if (lbls) {
				v = lbls[v] || v;
			}
			if (v && k.endsWith("_at")) {
				v = main[$td.hasClass('date') ? 'format_date' : 'format_time'](v);
			}
			if ($c.length) {
				var $s = $c.children('s');
				($s.length ? $s : $c).text(v);
			} else {
				$td.text(v);
			}
		}
	},

	// spinner
	button_spinner: function($p, btn) {
		return function() {
			$p.find('button.' + btn).prop('disabled', true).find('i').addClass('fa-spin');
			main.blink_start($p);
		}
	},
	button_unspinner: function($p, btn, callback) {
		return function() {
			$p.find('button.' + btn).prop('disabled', false).find('i').removeClass('fa-spin');
			main.blink_stop($p);
			if (callback) {
				callback();
			}
		}
	},

	// blink
	blink_start: function($e) {
		$e.addClass('ui-blink-1s');
	},
	blink_stop: function($e) {
		$e.removeClass('ui-blink-1s');
	},
	blink: function($e) {
		$e.addClass('ui-blink-1s2');
		setTimeout(function() { $e.removeClass('ui-blink-1s2'); }, 2000);
	},
	summernoteLangs: {
		"ar-AR": "ar-AR",
		"az-AZ": "az-AZ",
		"bg-BG": "bg-BG",
		"bn-BD": "bn-BD",
		"ca-ES": "ca-ES",
		"cs-CZ": "cs-CZ",
		"da-DK": "da-DK",
		"de-CH": "de-CH",
		"de-DE": "de-DE",
		"el-GR": "el-GR",
		"en-US": "en-US",
		"es-ES": "es-ES",
		"es-EU": "es-EU",
		"fa-IR": "fa-IR",
		"fi-FI": "fi-FI",
		"fr-FR": "fr-FR",
		"gl-ES": "gl-ES",
		"he-IL": "he-IL",
		"hr-HR": "hr-HR",
		"hu-HU": "hu-HU",
		"id-ID": "id-ID",
		"it-IT": "it-IT",
		"ja-JP": "ja-JP",
		"ko-KR": "ko-KR",
		"lt-LT": "lt-LT",
		"lt-LV": "lt-LV",
		"mn-MN": "mn-MN",
		"nb-NO": "nb-NO",
		"nl-NL": "nl-NL",
		"pl-PL": "pl-PL",
		"pt-BR": "pt-BR",
		"pt-PT": "pt-PT",
		"ro-RO": "ro-RO",
		"ru-RU": "ru-RU",
		"sk-SK": "sk-SK",
		"sl-SI": "sl-SI",
		"sr-RS-Latin": "sr-RS-Latin",
		"sr-RS": "sr-RS",
		"sv-SE": "sv-SE",
		"ta-IN": "ta-IN",
		"th-TH": "th-TH",
		"tr-TR": "tr-TR",
		"uk-UA": "uk-UA",
		"uz-UZ": "uz-UZ",
		"vi-VN": "vi-VN",
		"zh-CN": "zh-CN",
		"zh-TW": "zh-TW",
		"ar": "ar-AR",
		"az": "az-AZ",
		"bg": "bg-BG",
		"bn": "bn-BD",
		"ca": "ca-ES",
		"cs": "cs-CZ",
		"da": "da-DK",
		"de": "de-DE",
		"el": "el-GR",
		"en": "en-US",
		"es": "es-ES",
		"es": "es-EU",
		"fa": "fa-IR",
		"fi": "fi-FI",
		"fr": "fr-FR",
		"gl": "gl-ES",
		"he": "he-IL",
		"hr": "hr-HR",
		"hu": "hu-HU",
		"id": "id-ID",
		"it": "it-IT",
		"ja": "ja-JP",
		"ko": "ko-KR",
		"lt": "lt-LT",
		"mn": "mn-MN",
		"nb": "nb-NO",
		"nl": "nl-NL",
		"pl": "pl-PL",
		"pt": "pt-PT",
		"ro": "ro-RO",
		"ru": "ru-RU",
		"sk": "sk-SK",
		"sl": "sl-SI",
		"sr": "sr-RS",
		"sv": "sv-SE",
		"ta": "ta-IN",
		"th": "th-TH",
		"tr": "tr-TR",
		"uk": "uk-UA",
		"uz": "uz-UZ",
		"vi": "vi-VN",
		"zh": "zh-CN",
		"zh-HK": "zh-CN"
	},
	summernote: function($el) {
		if ($el.length) {
			var sno = {
				fontSizes: ['8', '9', '10', '11', '12', '14', '16', '18', '20', '24', '36'],
				toolbar: [
					[ 'style', [ 'style', 'fontname', 'fontsize', 'color' ] ],
					[ 'text', [ 'bold', 'italic', 'underline', 'strikethrough', 'superscript', 'subscript' ] ],
					[ 'para', [ /*'height', */'paragraph', 'ol', 'ul' ] ],
					[ 'insert', [ 'hr', 'table', 'link', 'picture', 'video' ] ],
					[ 'edit', [ 'undo', 'redo', 'clear' ] ],
					[ 'misc', [ 'codeview', 'fullscreen', 'help' ] ]
				]
			};

			var hln = $('html').attr('lang'), sln = main.summernoteLangs[hln];
			if (hln || sln) {
				sno.lang = (sln ? sln : hln);
			}
			$el.removeAttr('summernote').summernote(sno);

			// summernote bs5 bug fix
			// $('.note-toolbar').find('[data-toggle]').each(function() {
			// 	$(this).attr('data-bs-toggle', $(this).attr('data-toggle')).removeAttr('data-toggle');
			// });
		}
	},

	clip_init: function() {
		// ellipsis
		function isEllipsised(el) {
			return el.scrollHeight > el.clientHeight + 2;
		}

		$(document)
			.on('mouseenter', '.clip2', function() {
				$(this).toggleClass('ellipsised', isEllipsised(this));
			})
			.on('click', '.clip2', function() {
				if (isEllipsised(this)) {
					main.popup_message({
						content: $(this).data('content') || $(this).html(),
					}, this);
					return false;
				}
			});
	},
	header_init: function() {
		// header theme switch
		$('#header .themedrop a').on('click', function(e) {
			e.preventDefault();

			var $a = $(this), t = $a.attr('href').substring(1);

			localStorage.theme = t;

			if (t == 'auto') {
				t = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
			}
			$('html').attr('data-bs-theme', t);
			$('#header .themedrop a').removeClass('active');
			$a.addClass('active');

			$('#header .themedrop button').find('i').attr('class', $a.find('i').attr('class'));
		}).filter('[href="#' + localStorage.theme + '"]').trigger('click');

		// header locale switch
		$('#header .langdrop a').on('click', function() {
			var $a = $(this), t = $a.attr('href').substring(1);

			$.cookie('X_LOCALE', t, { path: main.base + '/' });

			location.reload();
			return false;
		});
	},
	sidenavi_init: function() {
		// sidenavi
		$('#sidenavi i').each(function() {
			$(this).attr('title', $(this).next('span').text());
		});

		// sidenavi control
		$('#sidectrl').on('click', function() {
			$(this).toggleClass('active');
			$('body').toggleClass('minimal');
		});
	},
	init: function() {
		main.clip_init();
		main.header_init();
		main.sidenavi_init();

		// summernote
		main.summernote($('textarea[summernote]'));
	}
};

//----------------------------------------------------
(function($) {
	// enable script cache
	$.enableScriptCache();

	// set cookie defaults
	$.extend($.cookie.defaults, main.cookie);

	// set toast defaults
	$.extend($.toast.defaults, {
		position: 'top center'
	});

	// set popup defaults
	$.extend($.popup.defaults, {
		transition: 'scaleIn'
	});

	// get meta properties
	$.extend(main, main.meta_props());

	// ajax setup
	main.ajax_setup();

	// popup setup
	$.popup.defaults.ajaxFail = main.popup_ajax_fail($.popup.defaults.ajaxFail);

	// load init
	$(window).on('load', main.init);
})(jQuery);

