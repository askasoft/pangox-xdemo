(function($) {
	var sskey = "a.auditlogs";

	//----------------------------------------------------
	// list: pager & sorter
	//
	function auditlogs_reset() {
		$('#auditlogs_listform [name="p"]').val(1);
		$('#auditlogs_listform').formClear(true).submit();
		return false;
	}

	function auditlogs_search(evt, callback) {
		var $f = $('#auditlogs_listform'), vs = main.form_input_values($f);

		main.sssave(sskey, vs);
		main.location_replace_search(vs);

		$.ajax({
			url: './list',
			method: 'POST',
			data: $.param(vs, true),
			beforeSend: function() {
				main.form_clear_invalid($f);
				main.loadmask();
			},
			success: function(data) {
				main.list_build($('#auditlogs_list'), data);

				$('#auditlogs_table td.detail > p').each(function() {
					var $p = $(this);
					try {
						var jo = JSON.parse($p.text());
						var $t = $('<table class="table">'), $tb = $('<tbody>');
						for (var k in jo) {
							var v = jo[k];
							if (typeof(v) != 'string') {
								v = JSON.stringify(v);
							}
							$tb.append($('<tr>').append(
								$('<td>').text(k),
								$('<td>').append($('<pre>').text(v))
							));
						}
						$p.data('content', $t.append($tb).html());
					} catch (ex) {
						console.log(ex);
						// $b.append($('<pre>').text(detail));
					}
				});
				if (callback) {
					setTimeout(callback, 100);
				}
			},
			error: main.form_ajax_error($f),
			complete: main.unloadmask
		});
		return false;
	}


	//----------------------------------------------------
	// export
	//
	function auditlogs_export() {
		$.ajaf({
			url: './export/csv',
			method: 'POST',
			data: $('#auditlogs_listform').serializeArray(),
			beforeSend: main.loadmask,
			error: main.ajax_error,
			complete: main.unloadmask
		});
		return false;
	}


	//----------------------------------------------------
	// deletes (selected / all)
	//
	function auditlogs_deletes_all() {
		main.popup_danger_confirm({
			message: $(this).data('confirm'),
			onok: auditlogs_deletes.callback(true)
		}, this);
	}

	function auditlogs_deletes_sel() {
		main.popup_danger_confirm({
			message: $(this).data('confirm'),
			onok: auditlogs_deletes.callback(false)
		}, this);
	}

	function auditlogs_deletes(all) {
		var ids = all ? '*' : main.get_table_checked_ids($('#auditlogs_table')).join(',');

		$.ajax({
			url: './deletes',
			method: 'POST',
			data: {
				id: ids
			},
			dataType: 'json',
			beforeSend: main.loadmask,
			success: function(data) {
				$p.popup('hide');

				$.toast({
					icon: 'success',
					text: data.success
				});

				(all ? auditlogs_reset : auditlogs_search)();
			},
			error: main.ajax_error,
			complete: main.unloadmask
		});
		return false;
	}


	//----------------------------------------------------
	// deletes (batch)
	//
	function auditlogs_deletebat() {
		var $p = $('#auditlogs_deletebat_popup').popup('update', { keyboard: false });
		var vs = main.form_input_values($p.find('form'));

		$.ajax({
			url: './deleteb',
			method: 'POST',
			data: $.param(vs, true),
			dataType: 'json',
			beforeSend: main.form_ajax_start($p),
			success: function(data) {
				$p.popup('hide');

				$.toast({
					icon: 'success',
					text: data.success
				});

				auditlogs_search();
			},
			error: main.form_ajax_error($p),
			complete: function() {
				$p.unloadmask().popup('update', { keyboard: true });
			}
		});
		return false;
	}

	//----------------------------------------------------
	// init
	//
	function auditlogs_init() {
		main.list_init('auditlogs', sskey);

		$('#auditlogs_listform')
			.on('reset', auditlogs_reset)
			.on('submit', auditlogs_search)
			.submit();

		$('#auditlogs_export').on('click', auditlogs_export);

		$('#auditlogs_deletesel').on('click', auditlogs_deletes_sel);
		$('#auditlogs_deleteall').on('click', auditlogs_deletes_all);

		$('#auditlogs_deletebat_popup')
			.on('submit', 'form', auditlogs_deletebat)
			.on('click', '.ui-popup-footer button[type=submit]', auditlogs_deletebat);

	}

	$(window).on('load', auditlogs_init);
})(jQuery);
